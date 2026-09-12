<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { expectedCoverageGroups } from '$lib/features/collection-coverage/domain/collection-coverage-query';
	import { coverageGroupLabel } from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import {
		previewRangeCollection,
		createRangeCollection,
		getRangeRequestByKey
	} from '../api/range-collection-api';
	import { rangeGroupKey } from '../domain/range-collection-input';
	import { toRangeError, type RangeError } from '../domain/range-collection-error';
	import {
		rangeErrorMessage,
		rangeKstInputToUtc,
		rangeWindowLabel,
		rangeUtcToKstInput,
		rangeWindowInputIssue,
		rangeCollectionPlanLabel
	} from '../domain/range-collection-presentation';
	import {
		canConfirmRangePreview,
		createRangeSubmission,
		isRangeSubmissionLocked,
		type RangeSubmissionState
	} from '../domain/range-collection-submission';
	import type {
		RangeMode,
		RangeSelection,
		RangeCollectionProfile
	} from '../domain/range-collection';
	import RangePreviewPanel from './RangePreviewPanel.svelte';
	import RangeReceiptPanel from './RangeReceiptPanel.svelte';
	import RangeRequestConfirmation from './RangeRequestConfirmation.svelte';

	let {
		recoveryKey,
		onRecoveryKey,
		onLock,
		initialSelection = null,
		canOperate,
		navigationPending = false
	}: {
		recoveryKey: string | null;
		onRecoveryKey: (key: string | null) => void;
		onLock: (locked: boolean) => void;
		initialSelection?: RangeSelection | null;
		canOperate: boolean;
		navigationPending?: boolean;
	} = $props();
	const groups = expectedCoverageGroups();
	let selected = $state<string[]>([]);
	let start = $state('');
	let end = $state('');
	let mode = $state<RangeMode>('MISSING_ONLY');
	let collectionProfile = $state<RangeCollectionProfile>('LIST_ONLY');
	const profileIssue = $derived(collectionProfile === 'LIST_WITH_DETAILS' && mode !== 'FORCE');
	let pageSize = $state<number | undefined>(1000);
	let reason = $state('');
	let forceConfirmed = $state(false);
	let now = $state(0);
	let snapshot = $state<RangeSubmissionState | null>(null);
	let inputError = $state<RangeError | null>(null);
	let open = $state(false);
	let confirmedReason = '';
	let confirmedForce = false;
	let description = $state('');
	let controller: ReturnType<typeof createRangeSubmission> | null = null;
	const locked = $derived(snapshot !== null && isRangeSubmissionLocked(snapshot));
	const formDisabled = $derived(
		!canOperate ||
			locked ||
			navigationPending ||
			snapshot?.phase === 'received' ||
			snapshot?.phase === 'rejected'
	);
	const windowIssue = $derived(now ? rangeWindowInputIssue(start, end, now) : null);
	const ready = $derived(
		canOperate &&
			!navigationPending &&
			windowIssue === null &&
			!profileIssue &&
			snapshot?.phase === 'editing' &&
			canConfirmRangePreview(snapshot.preview, now) &&
			reason.trim().length > 0 &&
			reason.length <= 500 &&
			(mode !== 'FORCE' || forceConfirmed)
	);
	const error = $derived(inputError ?? snapshot?.error ?? snapshot?.previewError ?? null);

	/** 페이지별 메모리 상태만 만들고 초기 진입·새로고침에서 POST나 복구 GET을 자동 실행하지 않는다. */
	onMount(() => {
		if (initialSelection) {
			start = rangeUtcToKstInput(initialSelection.windowStart);
			end = rangeUtcToKstInput(initialSelection.windowEndExclusive);
			selected = initialSelection.expectedGroups.map(rangeGroupKey);
		}
		controller = createRangeSubmission(
			{
				preview: (input) => previewRangeCollection(fetch, input),
				create: (input) => createRangeCollection(fetch, input),
				recover: (key) => getRangeRequestByKey(fetch, key),
				recoveryKey: onRecoveryKey,
				changed: (value) => {
					snapshot = value;
				},
				uuid: () => crypto.randomUUID(),
				now: () => Date.now()
			},
			recoveryKey
		);
		snapshot = controller.state;
		now = Date.now();
		// API polling이 아니라 서버 expiresAt 안내를 위한 화면 시계다.
		const clock = setInterval(() => {
			now = Date.now();
		}, 1000);
		return () => {
			clearInterval(clock);
			controller?.dispose();
		};
	});
	/** 접수 중·불명확 상태만 route에 전달하여 UUID를 버리는 탐색을 막는다. */
	$effect(() => {
		onLock(locked);
	});
	/** 운영 권한을 잃으면 전송 전 확인창만 닫는다. 이미 보낸 요청의 상태와 응답 대기는 보존한다. */
	$effect(() => {
		if (!canOperate && snapshot?.phase !== 'sending') open = false;
	});
	/** 선택 입력 변경은 미리보기·추가 확인만 취소한다. 전송 후에는 입력 자체가 잠겨 있다. */
	function changed() {
		inputError = null;
		forceConfirmed = false;
		open = false;
		controller?.invalidatePreview();
	}
	/** 클릭 당시 운영 권한과 KST 입력을 확인한 뒤 미리보기만 요청한다. */
	async function preview(event: SubmitEvent) {
		event.preventDefault();
		if (
			!canOperate ||
			!controller ||
			formDisabled ||
			windowIssue !== null ||
			profileIssue ||
			snapshot?.previewPhase === 'loading'
		)
			return;
		inputError = null;
		open = false;
		forceConfirmed = false;
		try {
			await controller.preview({
				selection: {
					windowStart: rangeKstInputToUtc(start),
					windowEndExclusive: rangeKstInputToUtc(end),
					expectedGroups: groups.filter((group) => selected.includes(rangeGroupKey(group)))
				},
				mode,
				collectionProfile,
				pageSize: pageSize ?? 0
			});
		} catch (failure) {
			inputError = toRangeError(failure, 'preview');
		}
	}
	/** 미리보기 취소는 이미 접수한 요청을 취소한다는 뜻이 아니다. */
	function cancelPreview() {
		controller?.invalidatePreview();
		open = false;
		forceConfirmed = false;
	}
	/** 운영 권한이 있을 때만 대화상자에 실제 사유·FORCE 값을 고정해 보여준다. */
	function confirm() {
		if (!canOperate || !ready || !snapshot?.preview) return;
		confirmedReason = reason;
		confirmedForce = forceConfirmed;
		description = `${rangeWindowLabel(snapshot.preview.normalizedSelection.windowStart, snapshot.preview.normalizedSelection.windowEndExclusive)}. 원래 선택 ${snapshot.preview.normalizedSelection.expectedGroups.length}개 그룹 중 실제 대상 ${snapshot.preview.summary.targetCount}개를 접수합니다. 제외·경합 구간은 실행되지 않습니다. 수집 범위: ${rangeCollectionPlanLabel(snapshot.preview)}. 모드: ${mode}. 사유: ${reason.trim()}`;
		open = true;
	}
	/** 클릭 시점 권한·TTL을 재검사하고 한 번만 전송한다. 권한 변경으로 이미 보낸 요청은 취소하지 않는다. */
	async function submit() {
		if (
			!canOperate ||
			!controller ||
			navigationPending ||
			windowIssue !== null ||
			snapshot?.phase === 'sending'
		)
			return;
		await controller.submit(confirmedReason, confirmedForce);
		open = false;
	}
	/** 불명확한 원래 키를 수동으로 한 번 조회한다. */
	async function recover() {
		await controller?.recover();
	}
	/** 현재 운영 권한과 화면 메모리에 남은 원본문이 있을 때만 같은 요청을 수동 재전송한다. */
	async function retry() {
		if (!canOperate || navigationPending) return;
		await controller?.retry();
	}
	/** 확정 접수증·거절 뒤 사용자가 선택한 새 요청만 초기 입력으로 돌아간다. */
	function startNew() {
		if (!canOperate) return;
		controller?.startNew();
		inputError = null;
		reason = '';
		forceConfirmed = false;
		open = false;
	}
	/** 사유 수정은 비용 계획을 바꾸지 않지만 열려 있는 최종 확인은 다시 받아야 한다. */
	function reasonChanged() {
		open = false;
		inputError = null;
	}
</script>

{#if snapshot}
	<div class="flow">
		{#if !canOperate}<p class="permission-notice" role="status">
				구간 수집 운영 권한이 없어 새 미리보기·접수·재전송을 할 수 없습니다. 이미 전송한 요청은
				취소되지 않으며 기존 요청 키의 조회와 접수증 확인은 유지됩니다.
			</p>{/if}
		{#if error}<div class="error" role="alert">
				{rangeErrorMessage(error)}{#if error.code}<small>오류 코드: {error.code}</small>{/if}
				{#if locked && error.kind === 'unauthenticated'}
					<p>
						현재 복구 탭과 주소의 요청 키를 유지하세요. 새 탭에서 로그인한 뒤 이 탭으로 돌아와 원래
						요청 확인을 눌러주세요.
					</p>
					<a href={resolve('/login')} target="_blank" rel="noopener noreferrer">새 탭에서 로그인</a>
				{/if}
			</div>{/if}
		{#if snapshot.phase === 'uncertain' || snapshot.phase === 'recovering' || snapshot.phase === 'sending'}
			<section
				class="panel recovery"
				aria-labelledby="range-recovery-title"
				aria-busy={snapshot.phase !== 'uncertain'}
			>
				<h2 id="range-recovery-title">
					{snapshot.phase === 'sending'
						? '접수 응답을 기다리고 있습니다'
						: snapshot.phase === 'recovering'
							? '원래 요청을 확인하고 있습니다'
							: '접수 결과가 불명확합니다'}
				</h2>
				<p>
					이 요청을 확인하기 전에는 새 요청을 만들거나 다른 화면으로 이동할 수 없습니다. 새로고침
					후에도 주소의 요청 키로 조회할 수 있습니다.
				</p>
				<p class="key">복구 요청 키: {snapshot.requestKey}</p>
				{#if snapshot.waitTimedOut}<p>
						30초 동안 응답을 받지 못해 대기를 마쳤습니다. 서버 처리를 취소한 것이 아닙니다. 먼저
						원래 요청 확인으로 접수 여부를 조회해주세요.
					</p>{/if}
				{#if !snapshot.hasBody}<p>
						새로고침 전 본문은 저장하지 않았습니다. 요청 조회만 가능하며 다시 전송하지 않습니다.
					</p>{/if}
				<div class="actions">
					<button type="button" disabled={snapshot.phase !== 'uncertain'} onclick={recover}
						>원래 요청 확인</button
					>
					{#if snapshot.hasBody}<button
							type="button"
							disabled={!canOperate || snapshot.phase !== 'uncertain'}
							onclick={retry}>같은 요청 다시 전송</button
						>{/if}
				</div>
				<p class="muted">
					자동 조회·재전송은 하지 않습니다. 계속 찾을 수 없다면 이 요청 키로 운영 담당자에게
					확인해주세요.
				</p>
			</section>
		{/if}
		{#if snapshot.receipt}<RangeReceiptPanel receipt={snapshot.receipt} />{/if}
		{#if snapshot.phase === 'received' || snapshot.phase === 'rejected'}
			{#if snapshot.phase === 'rejected'}<p role="status">
					이번 전송은 거절되었습니다. 입력과 새 미리보기를 다시 확인해주세요.
				</p>{/if}
			<button type="button" class="new-request" disabled={!canOperate} onclick={startNew}
				>새 요청 작성</button
			>
		{/if}
		{#if snapshot.phase !== 'received' && snapshot.phase !== 'rejected'}
			<form onsubmit={preview} class="panel">
				{#if snapshot.waitTimedOut && snapshot.previewPhase === 'error' && !locked}<p role="status">
						미리보기 응답을 30초 동안 받지 못했습니다. 자동 재조회하지 않으며 다시 미리보기를 요청할
						수 있습니다.
					</p>{/if}
				<h2>수집 요청 범위</h2>
				{#if windowIssue}<p role="alert">{windowIssue}</p>{/if}
				<p class="muted">
					KST 기준 최대 31일, 종료 시각은 포함하지 않습니다. 과거 구간만 접수할 수 있으며 서버가
					최종 확인합니다.
				</p>
				<fieldset disabled={formDisabled}>
					<legend>기간과 조회 그룹</legend>
					<div class="fields">
						<label
							>수집 범위<select bind:value={collectionProfile} onchange={changed}>
								<option value="LIST_ONLY">목록만 수집</option>
								<option value="LIST_WITH_DETAILS">목록과 상세 포함</option>
							</select></label
						>
						<label
							>시작 시각 (포함, KST)<input
								type="datetime-local"
								step="60"
								required
								bind:value={start}
								oninput={changed}
							/></label
						>
						<label
							>종료 시각 (제외, KST)<input
								type="datetime-local"
								step="60"
								required
								bind:value={end}
								oninput={changed}
							/></label
						>
					</div>
					<div class="groups">
						{#each groups as group (rangeGroupKey(group))}<label
								><input
									type="checkbox"
									value={rangeGroupKey(group)}
									bind:group={selected}
									onchange={changed}
								/>{coverageGroupLabel(group)}</label
							>{/each}
					</div>
					<div class="fields">
						<label
							>수집 방식<select bind:value={mode} onchange={changed}
								><option value="MISSING_ONLY">근거 부족 구간만 (MISSING_ONLY)</option><option
									value="FORCE">선택 범위 다시 확인 (FORCE)</option
								></select
							></label
						>
						<label
							>원천 페이지 크기<input
								type="number"
								min="1"
								max="1000"
								step="1"
								required
								bind:value={pageSize}
								oninput={changed}
							/></label
						>
					</div>
					{#if profileIssue}<p role="status">
							상세 포함은 선택 범위 다시 확인 (FORCE) 방식에서만 요청할 수 있습니다.
						</p>{/if}
					{#if collectionProfile === 'LIST_WITH_DETAILS'}<p>
							상세 포함은 추가 수집 계획입니다. 목록 검증 완료와 상세 공개·확보 여부는 별개이며
							미공개 또는 실패를 성공으로 판단하지 않습니다.
						</p>{/if}
					<div class="actions">
						<button
							type="submit"
							class="primary"
							disabled={snapshot.previewPhase === 'loading' || windowIssue !== null || profileIssue}
							>{snapshot.previewPhase === 'loading' ? '미리보기 확인 중…' : '미리보기 확인'}</button
						>
						{#if snapshot.previewPhase === 'loading' || snapshot.preview}<button
								type="button"
								onclick={cancelPreview}>미리보기 취소</button
							>{/if}
					</div>
				</fieldset>
			</form>
		{/if}
		{#if snapshot.preview && snapshot.phase !== 'received' && snapshot.phase !== 'rejected'}
			{#key snapshot.preview}<RangePreviewPanel preview={snapshot.preview} />{/key}
			<section class="panel" aria-labelledby="range-reason-title">
				<h2 id="range-reason-title">접수 사유와 최종 확인</h2>
				<label
					>접수 사유 (1~500자)<textarea
						bind:value={reason}
						oninput={reasonChanged}
						maxlength="500"
						rows="3"
						disabled={formDisabled}></textarea></label
				>
				{#if mode === 'FORCE'}<label class="force"
						><input type="checkbox" bind:checked={forceConfirmed} disabled={formDisabled} />선택한
						범위를 다시 확인하며, 추가 요청 비용과 제외·경합 구간을 확인했습니다.</label
					>{/if}
				{#if !canConfirmRangePreview(snapshot.preview, now)}<p class="muted">
						미리보기가 만료되었거나 지원되지 않거나 실행이 차단된 계획입니다. 새 미리보기를
						확인해주세요.
					</p>{/if}
				<button type="button" class="primary" disabled={!ready} onclick={confirm}
					>접수 내용 확인</button
				>
			</section>
		{/if}
	</div>
	<RangeRequestConfirmation
		{open}
		{description}
		confirming={snapshot.phase === 'sending'}
		onconfirm={submit}
		oncancel={() => {
			open = false;
		}}
	/>
{:else}<p role="status">요청 화면을 준비하고 있습니다.</p>{/if}

<style>
	.flow {
		display: grid;
		gap: 20px;
		min-width: 0;
	}
	.panel {
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		min-width: 0;
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--font-size-heading-6);
	}
	p {
		line-height: 1.65;
		overflow-wrap: anywhere;
	}
	.muted {
		color: var(--muted);
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	legend {
		font-weight: 600;
		margin-bottom: 12px;
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14px;
	}
	label {
		display: grid;
		gap: 8px;
		line-height: 1.5;
		min-width: 0;
	}
	input:not([type='checkbox']),
	select,
	textarea {
		width: 100%;
		box-sizing: border-box;
		min-height: 44px;
		min-width: 0;
		padding: 10px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: inherit;
		font: inherit;
	}
	.groups {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
		margin: 18px 0;
	}
	.groups label,
	.force {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
	}
	input[type='checkbox'] {
		width: 18px;
		height: 18px;
		flex-shrink: 0;
		accent-color: var(--primary);
	}
	.force {
		margin: 16px 0;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 16px;
	}
	button {
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button:disabled,
	fieldset:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.primary {
		background: var(--primary);
		color: var(--primary-foreground);
		border-color: var(--primary);
		margin-top: 12px;
	}
	.actions .primary {
		margin-top: 0;
	}
	.new-request {
		justify-self: start;
	}
	.error {
		padding: 14px;
		border: 1px solid var(--border);
		border-left: 4px solid var(--primary);
		border-radius: 6px;
		overflow-wrap: anywhere;
	}
	.error small {
		display: block;
		margin-top: 6px;
	}
	.recovery {
		border-left: 4px solid var(--primary);
	}
	.key {
		overflow-wrap: anywhere;
		font-family: monospace;
	}
	@media (max-width: 650px) {
		.fields {
			grid-template-columns: 1fr;
		}
		.groups {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.panel {
			padding: 14px;
		}
	}
	@media (max-width: 360px) {
		.groups {
			grid-template-columns: 1fr;
		}
	}
</style>
