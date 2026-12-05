<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import { updateWebAppVersion } from '$lib/features/app-versions/api/web-app-version-api';
	import {
		describeWebAppVersionFailure,
		isWebAppVersionSaveOutcomeUnknown,
		toWebAppVersionInput,
		type WebAppVersion
	} from '$lib/features/app-versions/domain/web-app-version';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// 화면 값은 route load 결과를 따른다(다시 불러오기 포함). 저장에 성공하면 이 화면이 받은 저장 결과로 덮어쓴다.
	let current = $derived<WebAppVersion | null>(data.version);
	let latest = $derived(data.version?.latestVersion ?? '');
	let minimum = $derived(data.version?.minimumVersion ?? '');
	let pending = $state<WebAppVersion | null>(null);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let reloadable = $state(false);
	let saved = $state(false);

	const label = (value: string | null) => value ?? '정하지 않음';

	/** 입력값을 저장 요청 값으로 정리하고 확인 창을 연다. 아직 서버에는 보내지 않는다. */
	function prepare(event: SubmitEvent) {
		event.preventDefault();
		error = null;
		reloadable = false;
		saved = false;
		pending = toWebAppVersionInput(latest, minimum);
	}

	/** 저장 결과를 모를 때 현재 값을 다시 읽는다. 이전 오류·저장 안내는 지운다. */
	async function reload() {
		error = null;
		reloadable = false;
		saved = false;
		await invalidateAll();
	}

	/** 확인한 값을 한 번 저장한다. 실패하면 입력을 그대로 두고 Backend가 알려 준 이유를 보여 준다. */
	async function confirm() {
		if (!pending || saving) return;
		saving = true;
		try {
			const result = await updateWebAppVersion(fetch, pending);
			current = result;
			latest = result.latestVersion ?? '';
			minimum = result.minimumVersion ?? '';
			saved = true;
		} catch (failure) {
			error = describeWebAppVersionFailure(failure, 'save');
			reloadable = isWebAppVersionSaveOutcomeUnknown(failure);
		} finally {
			saving = false;
			pending = null;
		}
	}
</script>

<PageHeader
	eyebrow="서비스 운영"
	title="웹 버전"
	description="사용자 웹이 자기 버전과 비교할 최신 버전과 최소 지원 버전을 정합니다. 저장하면 서버 재시작 없이 바로 반영됩니다."
/>

{#if !data.allowed}
	<PageState title="접근 권한이 없습니다" description="운영 정책 조회 권한이 필요합니다." />
{:else if current === null}
	<PageState
		title="웹 버전을 불러오지 못했습니다"
		description={data.failure ?? '잠시 뒤 다시 불러와 주세요.'}
		actionLabel="다시 불러오기"
		onaction={() => invalidateAll()}
	/>
{:else}
	<section class="current" aria-label="지금 저장된 값">
		<div>
			<span>최신 버전</span><strong data-testid="current-latest"
				>{label(current.latestVersion)}</strong
			>
		</div>
		<div>
			<span>최소 지원 버전</span><strong data-testid="current-minimum"
				>{label(current.minimumVersion)}</strong
			>
		</div>
	</section>

	<section class="editor">
		<h2>값 바꾸기</h2>
		<p class="help">
			숫자 1~3마디(예: 1.2.0)로 입력합니다. 빈 칸으로 저장하면 정하지 않은 상태로 돌아갑니다.
		</p>
		<ul class="help">
			<li>사용자 웹 버전이 최소 지원 버전보다 낮으면 업데이트 화면으로 막습니다.</li>
			<li>최신 버전보다만 낮으면 닫을 수 있는 새 버전 안내를 보여 줍니다.</li>
		</ul>
		<form onsubmit={prepare}>
			<fieldset disabled={saving}>
				<label
					>최신 버전<input
						name="latestVersion"
						bind:value={latest}
						autocomplete="off"
						placeholder="예: 1.2.0"
					/></label
				>
				<label
					>최소 지원 버전<input
						name="minimumVersion"
						bind:value={minimum}
						autocomplete="off"
						placeholder="예: 1.0.0"
					/></label
				>
				<button class="primary" type="submit">저장 내용 확인</button>
			</fieldset>
		</form>
		{#if error}
			<p class="error" role="alert">
				{error}
				{#if reloadable}<button type="button" onclick={reload}>다시 불러오기</button>{/if}
			</p>
		{/if}
		{#if saved}<p class="saved" role="status">저장했습니다. 사용자 웹에 바로 반영됩니다.</p>{/if}
	</section>
{/if}

<ConfirmDialog
	open={pending !== null}
	title="웹 버전을 저장할까요?"
	description={pending
		? `최신 버전: ${label(pending.latestVersion)} · 최소 지원 버전: ${label(pending.minimumVersion)}. 저장하면 사용자 웹에 바로 반영됩니다.`
		: ''}
	confirmLabel="저장"
	confirming={saving}
	onconfirm={confirm}
	oncancel={() => (pending = null)}
/>

<style>
	.current {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin: 20px 0;
	}
	.current div {
		display: grid;
		gap: 6px;
		min-width: 200px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.current span,
	.help {
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		line-height: 1.55;
	}
	.editor {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	ul.help {
		margin: 0;
		padding-left: 18px;
	}
	fieldset {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 12px;
		margin: 16px 0 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	label {
		display: grid;
		gap: 8px;
		font-size: var(--font-size-body-sm);
	}
	input,
	button {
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
	.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.error {
		color: var(--danger);
		font-size: var(--font-size-body-sm);
	}
	.error button {
		margin-left: 8px;
		color: var(--foreground);
	}
	.saved {
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
</style>
