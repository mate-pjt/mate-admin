<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import { requestBidNoticeCommand } from '../api/admin-bid-notice-api';
	import type {
		BidNoticeAdminAction,
		BidNoticeCommandAccepted,
		BidNoticeManagementSummary
	} from '../domain/admin-bid-notice';
	import {
		bidNoticeAdminActionLabel,
		bidNoticeDataQualityLabel,
		bidNoticeDataQualityTone
	} from '../domain/bid-notice-labels';
	import { formatDateTime } from '$lib/ui/format';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		noticeId,
		summary,
		loadError,
		canOperate,
		onretry,
		onaccepted
	}: {
		noticeId: string;
		summary: BidNoticeManagementSummary | null;
		loadError: LoadError | null;
		canOperate: boolean;
		onretry: () => void;
		onaccepted: () => void | Promise<void>;
	} = $props();

	let pending = $state<Partial<Record<BidNoticeAdminAction, boolean>>>({});
	let keys = $state<Partial<Record<BidNoticeAdminAction, string>>>({});
	let accepted = $state<Partial<Record<BidNoticeAdminAction, BidNoticeCommandAccepted>>>({});
	let errors = $state<Partial<Record<BidNoticeAdminAction, string>>>({});
	let confirmingAction = $state<BidNoticeAdminAction | null>(null);
	const confirmingLabel = $derived(
		confirmingAction ? bidNoticeAdminActionLabel(confirmingAction) : ''
	);

	function requestConfirmation(action: BidNoticeAdminAction) {
		if (!canOperate || pending[action] || accepted[action]) return;
		confirmingAction = action;
	}

	async function confirmRequest() {
		const action = confirmingAction;
		if (!action) return;
		await submit(action);
		confirmingAction = null;
	}

	async function submit(action: BidNoticeAdminAction) {
		if (!canOperate || pending[action] || accepted[action]) return;
		const key = keys[action] ?? crypto.randomUUID();
		keys[action] = key;
		pending[action] = true;
		errors[action] = undefined;
		try {
			accepted[action] = await requestBidNoticeCommand(fetch, noticeId, action, key);
			await onaccepted();
		} catch (error) {
			errors[action] =
				error instanceof Error ? error.message : '재수집 요청을 접수하지 못했습니다.';
		} finally {
			pending[action] = false;
		}
	}
</script>

<section class="management">
	<div class="heading">
		<div>
			<h2>관리 요약</h2>
			<p>최신 수집과 데이터 품질 상태입니다.</p>
		</div>
		{#if summary}<StatusBadge
				label={bidNoticeDataQualityLabel(summary.dataQualityStatus)}
				tone={bidNoticeDataQualityTone(summary.dataQualityStatus)}
			/>{/if}
	</div>
	{#if loadError}<PageState
			title={loadError.title}
			description={loadError.description}
			actionLabel="다시 시도"
			onaction={onretry}
		/>
	{:else if summary}
		<dl>
			<div>
				<dt>사용자 공개</dt>
				<dd>
					<StatusBadge
						label={summary.userPublished ? '공개됨' : '공개 전'}
						tone={summary.userPublished ? 'success' : 'warning'}
						compact
					/>
				</dd>
			</div>
			<div>
				<dt>품질 이슈</dt>
				<dd>{summary.qualityIssueCount}건</dd>
			</div>
			<div>
				<dt>최근 실행</dt>
				<dd>{summary.latestCollectionRunId ?? '연결된 실행 없음'}</dd>
			</div>
			<div>
				<dt>마지막 수집</dt>
				<dd>{formatDateTime(summary.lastCollectedAt)}</dd>
			</div>
			<div>
				<dt>마지막 보강</dt>
				<dd>{formatDateTime(summary.lastEnrichedAt)}</dd>
			</div>
			<div>
				<dt>노출 상태</dt>
				<dd>{summary.exclusionStatus === 'INCLUDED' ? '조회 포함' : '조회 제외'}</dd>
			</div>
			<div>
				<dt>리비전</dt>
				<dd>{summary.revision}</dd>
			</div>
		</dl>
		{#if canOperate && summary.availableActions.length}
			<div class="commands">
				<h3>수동 재수집</h3>
				<div class="buttons">
					{#each summary.availableActions as action (action)}<button
							type="button"
							disabled={pending[action] || Boolean(accepted[action])}
							onclick={() => requestConfirmation(action)}
							>{accepted[action]
								? '접수됨'
								: pending[action]
									? '요청 중…'
									: bidNoticeAdminActionLabel(action)}</button
						>{/each}
				</div>
				{#each summary.availableActions as action (action)}
					{#if accepted[action]}{@const result = accepted[action]}
						<div class="accepted" role="status">
							<strong
								>{bidNoticeAdminActionLabel(action)} 요청이 {result.duplicate
									? '이미 접수되어 있습니다.'
									: '접수되었습니다.'}</strong
							><span
								>요청 {result.requestId} · 실행 {result.manualExecutionId} · Run {result.collectionRunId}</span
							>
						</div>{/if}
					{#if errors[action]}<div class="command-error" role="alert">
							<strong>{bidNoticeAdminActionLabel(action)} 실패</strong><span>{errors[action]}</span>
						</div>{/if}
				{/each}
			</div>
		{/if}
	{/if}
</section>

<ConfirmDialog
	open={confirmingAction !== null}
	title={`${confirmingLabel} 요청`}
	description={`공고 ID ${noticeId}의 ${confirmingLabel} 작업을 Backend에 접수합니다. 계속하시겠습니까?`}
	confirmLabel="재수집 요청"
	confirming={confirmingAction ? Boolean(pending[confirmingAction]) : false}
	onconfirm={confirmRequest}
	oncancel={() => (confirmingAction = null)}
/>

<style>
	.management {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}
	h2,
	h3 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.heading p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		margin: 14px 0 0;
	}
	dl div {
		padding: 10px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
	}
	dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dd {
		margin: 4px 0 0;
		font-size: var(--font-size-body-sm);
		overflow-wrap: anywhere;
	}
	.commands {
		margin-top: 16px;
		padding-top: 16px;
		border-top: 1px solid var(--border);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 10px;
	}
	button {
		min-height: 34px;
		padding: 0 11px;
		border: 1px solid var(--primary);
		border-radius: 6px;
		background: var(--primary);
		color: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	button:disabled {
		border-color: var(--grayscale-300);
		background: var(--grayscale-200);
		color: var(--grayscale-600);
		cursor: default;
	}
	.accepted,
	.command-error {
		display: grid;
		gap: 3px;
		margin-top: 9px;
		padding: 10px;
		border-radius: 6px;
		font-size: var(--font-size-caption);
	}
	.accepted {
		background: var(--primary-100);
		color: var(--primary-800);
	}
	.command-error {
		background: #fff7f7;
		color: var(--danger);
	}
	@media (max-width: 680px) {
		dl {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
