<script lang="ts">
	import { resolve } from '$app/paths';
	import { onDestroy, untrack } from 'svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import { formatDateTime } from '$lib/ui/format';
	import { createReminderState } from '../domain/deadline-reminder-state';
	import {
		validateReminderInterval,
		type DeadlineReminderRule,
		type ReminderUnit
	} from '../domain/deadline-reminder-rule';
	import type { ReminderFailure } from '../domain/deadline-reminder-error';
	import ReminderConfirmation from './ReminderConfirmation.svelte';
	let {
		rules,
		failure
	}: { rules: DeadlineReminderRule[] | null; failure: ReminderFailure | null } = $props();
	// 초기 조회는 route가 소유한다. 이 화면 안에서 발생한 변경·재조회는 별도 상태로 관리한다.
	const controller = untrack(() => createReminderState(fetch, rules, failure));
	onDestroy(controller.dispose);
	const labels: Record<ReminderUnit, string> = { DAY: '일', HOUR: '시간', MINUTE: '분' };
	let value = $state('');
	let unit = $state<ReminderUnit>('DAY');
	let editing = $state<DeadlineReminderRule | undefined>();
	let trigger = $state<HTMLElement | null>(null);
	let valueInput: HTMLInputElement;
	let refreshButton: HTMLButtonElement;
	let listHeading: HTMLHeadingElement;
	let blocked = $derived($controller.phase !== 'idle' || $controller.requiresRefresh);
	let validation = $derived(
		validateReminderInterval(value, unit, $controller.rules ?? [], editing?.id)
	);
	let pending = $derived($controller.pending);
	// 확인에 고정한 대상·입력으로 실제 영향을 설명한다. 같은 환산 간격이면 적용 시작 보존을 안내한다.
	let description = $derived(
		pending
			? pending.kind === 'delete'
				? `${pending.target.value}${labels[pending.target.unit]} 전 규칙을 삭제합니다. 이미 전달된 알림 이력은 삭제되지 않습니다.`
				: `${pending.kind === 'update' ? `${pending.target.value}${labels[pending.target.unit]} 전 규칙을 ` : ''}${pending.input.value}${labels[pending.input.unit]} 전으로 ${pending.kind === 'create' ? '추가' : '수정'}합니다. ${pending.kind === 'update' && pending.target.offsetMinutes === pending.input.value * (pending.input.unit === 'DAY' ? 1440 : pending.input.unit === 'HOUR' ? 60 : 1) ? '같은 간격의 표시 단위만 바꾸므로 기존 적용 시작을 유지합니다.' : '새 간격의 과거 예정 시점은 소급하지 않으며 미래 알림부터 적용됩니다.'}`
			: ''
	);

	/** 선택한 규칙의 조회 버전을 복사하고 원문 문자열 입력창에서 수정하도록 이동한다. */
	function edit(rule: DeadlineReminderRule) {
		if (blocked) return;
		editing = { ...rule };
		value = String(rule.value);
		unit = rule.unit;
		valueInput.focus();
	}
	/** 편집 대상을 해제하고 새 규칙 입력을 빈 값으로 시작한다. 초기 규칙을 생성하지 않는다. */
	function resetEditor() {
		editing = undefined;
		value = '';
		unit = 'DAY';
	}
	/** 원문 입력을 검증하고 실제 변경 전에 확인 창을 연다. 복귀할 버튼 위치도 보관한다. */
	function prepare(event: SubmitEvent) {
		event.preventDefault();
		trigger = event.submitter as HTMLElement | null;
		controller.prepare(editing ? 'update' : 'create', value, unit, editing);
	}
	/** 삭제할 규칙과 현재 버전을 확인 내용에 고정한다. 아직 서버에는 요청하지 않는다. */
	function remove(rule: DeadlineReminderRule, event: MouseEvent) {
		trigger = event.currentTarget as HTMLElement;
		controller.prepare('delete', '', unit, rule);
	}
	/** 한 번 확인한 변경을 요청하고 편집 입력을 비운다. 실패·재조회 안내는 상태 정책이 보존한다. */
	async function confirm() {
		const result = controller.confirm();
		resetEditor();
		await result;
	}
	/** 명시적 재시도는 편집을 해제하고 조회만 실행한다. 이전 저장 요청을 재사용하지 않는다. */
	function refresh() {
		resetEditor();
		void controller.refresh();
	}
	/** 원래 버튼이 삭제되거나 조회 중 비활성화되면 목록 제목으로 포커스를 돌린다. */
	function fallbackFocus() {
		if (listHeading?.isConnected) listHeading.focus();
	}
</script>

<aside class="notice">
	<strong>현재 연결된 Backend의 서비스 공통 설정</strong>
	<p>
		새 간격의 과거 예정 시점은 소급하지 않고 미래 알림부터 적용합니다. 같은 간격의 표시 단위만
		바꾸면 기존 적용 시작을 유지합니다. 삭제해도 이미 전달된 알림 이력은 남습니다.
	</p>
</aside>
<div class="toolbar">
	<h2 bind:this={listHeading} tabindex="-1">활성 알림 규칙</h2>
	<button
		bind:this={refreshButton}
		type="button"
		disabled={$controller.phase !== 'idle'}
		onclick={refresh}>{$controller.phase === 'loading' ? '목록 조회 중…' : '최신 목록 조회'}</button
	>
</div>
{#if $controller.message}<p class="notice" role="status">{$controller.message}</p>{/if}
{#if $controller.failure === 'unauthenticated'}<p>
		<a
			href={resolve(
				`/login?redirect=${encodeURIComponent(resolve('/operation-policies/deadline-reminders'))}`
			)}>다시 로그인</a
		>
	</p>{/if}
{#if $controller.phase === 'loading'}<p role="status">최신 규칙을 불러오고 있습니다.</p>{/if}
{#if $controller.rules === null}
	<PageState
		title="목록을 불러오지 못했습니다"
		description="최신 목록 조회로 다시 확인해 주세요. 조회 전에는 규칙을 변경할 수 없습니다."
	/>
{:else}
	{#if $controller.requiresRefresh}<p class="stale">
			아래 목록은 최신 여부를 확인하지 못한 이전 조회 결과입니다. 다시 조회한 뒤 변경해 주세요.
		</p>{/if}
	{#if $controller.rules.length === 0}<PageState
			title="활성 알림 규칙이 없습니다"
			description="서비스 공통 마감 사전 알림 간격을 추가할 수 있습니다."
		/>
	{:else}<div class="table-wrap">
			<table>
				<caption>현재 활성 규칙과 적용 시작 시각 (한국 시간)</caption><thead
					><tr
						><th scope="col">기준 간격</th><th scope="col">적용 시작 (한국 시간)</th><th scope="col"
							>상태</th
						><th scope="col">관리</th></tr
					></thead
				><tbody
					>{#each $controller.rules as rule (rule.id)}<tr
							><td>{rule.value}{labels[rule.unit]} 전</td><td
								><time datetime={rule.effectiveFrom}>{formatDateTime(rule.effectiveFrom)}</time></td
							><td><StatusBadge label="활성" tone="success" compact /></td><td class="actions"
								><button
									type="button"
									disabled={blocked}
									aria-label={`${rule.value}${labels[rule.unit]} 전 규칙 수정`}
									onclick={() => edit(rule)}>수정</button
								><button
									type="button"
									disabled={blocked}
									aria-label={`${rule.value}${labels[rule.unit]} 전 규칙 삭제`}
									onclick={(event) => remove(rule, event)}>삭제</button
								></td
							></tr
						>{/each}</tbody
				>
			</table>
		</div>{/if}
{/if}
<section class="editor">
	<h2>{editing ? '알림 규칙 수정' : '알림 규칙 추가'}</h2>
	<form onsubmit={prepare}>
		<fieldset disabled={blocked}>
			<legend class="sr-only">알림 간격 입력</legend>
			<div class="inputs">
				<label for="reminder-value"
					>마감 전 간격<input
						bind:this={valueInput}
						id="reminder-value"
						type="text"
						inputmode="numeric"
						bind:value
						autocomplete="off"
						aria-describedby="reminder-input-help"
						aria-invalid={value !== '' && !validation.valid}
					/></label
				><label for="reminder-unit"
					>단위<select id="reminder-unit" bind:value={unit}
						><option value="DAY">일</option><option value="HOUR">시간</option><option value="MINUTE"
							>분</option
						></select
					></label
				>
			</div>
			<p id="reminder-input-help">
				{value !== '' && !validation.valid
					? validation.message
					: '양의 정수를 입력하세요. 같은 간격은 하나만 등록할 수 있습니다.'}
			</p>
			<div class="actions">
				<button class="primary" type="submit" disabled={!validation.valid}
					>{editing ? '수정 내용 확인' : '추가 내용 확인'}</button
				>{#if editing}<button type="button" onclick={resetEditor}>수정 취소</button>{/if}
			</div>
		</fieldset>
	</form>
</section>
{#if pending}<ReminderConfirmation
		{description}
		busy={$controller.phase === 'mutating'}
		onconfirm={confirm}
		oncancel={controller.cancel}
		returnFocus={trigger}
		{fallbackFocus}
	/>{/if}

<style>
	.notice {
		margin: 20px 0;
		padding: 14px 16px;
		border: 1px solid var(--primary-300);
		border-radius: 8px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
		line-height: 1.55;
	}
	p {
		line-height: 1.55;
	}
	.notice p {
		margin: 6px 0 0;
	}
	.toolbar,
	.actions,
	.inputs {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}
	.toolbar {
		justify-content: space-between;
		margin: 18px 0 12px;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	button,
	input,
	select {
		min-height: 36px;
		padding: 0 12px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
	}
	button {
		cursor: pointer;
		font-weight: var(--font-weight-semibold);
	}
	button:disabled,
	fieldset:disabled {
		opacity: 0.65;
		cursor: default;
	}
	.primary {
		color: var(--primary-foreground);
		background: var(--primary);
		border-color: var(--primary);
	}
	.table-wrap {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		text-align: left;
		font-size: var(--font-size-body-sm);
	}
	caption {
		text-align: left;
		padding: 12px 16px;
		color: var(--muted);
	}
	th,
	td {
		padding: 14px 16px;
		border-top: 1px solid var(--border);
		white-space: nowrap;
	}
	th {
		background: var(--grayscale-50);
	}
	.editor {
		margin-top: 20px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	fieldset {
		border: 0;
		padding: 0;
		margin: 16px 0 0;
		min-width: 0;
	}
	label {
		display: grid;
		gap: 8px;
		font-size: var(--font-size-body-sm);
	}
	input {
		width: min(100%, 220px);
		box-sizing: border-box;
	}
	form p,
	.stale {
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
