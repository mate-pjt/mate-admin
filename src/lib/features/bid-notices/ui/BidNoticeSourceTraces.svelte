<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidNoticeSourceTrace, PageResult } from '../domain/admin-bid-notice';
	import { bidNoticeCollectionOperationLabel } from '../domain/bid-notice-labels';
	import {
		processingJobStatusLabel,
		statusTone
	} from '$lib/features/collection-runs/domain/collection-run-labels';
	import { formatDateTime } from '$lib/ui/format';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		traces,
		loadError,
		onretry
	}: {
		traces: PageResult<BidNoticeSourceTrace> | null;
		loadError: LoadError | null;
		onretry: () => void;
	} = $props();
</script>

<section>
	<div class="heading">
		<div>
			<h2>수집 trace</h2>
			<p>이 공고가 포함된 수집 실행과 처리 근거입니다.</p>
		</div>
		{#if traces}<strong>{traces.totalElements}건</strong>{/if}
	</div>
	{#if loadError}<PageState
			title={loadError.title}
			description={loadError.description}
			actionLabel="다시 시도"
			onaction={onretry}
		/>
	{:else if traces}
		{#if traces.items.length}<div class="trace-list">
				{#each traces.items as trace (trace.key)}<article>
						<div class="trace-head">
							<div>
								<strong>{bidNoticeCollectionOperationLabel(trace.operation)}</strong><small
									>{trace.sourceEndpoint} · {trace.requestKey}</small
								>
							</div>
							<StatusBadge
								label={processingJobStatusLabel(trace.jobStatus)}
								tone={statusTone(trace.jobStatus)}
								compact
							/>
						</div>
						<dl>
							<div>
								<dt>Payload</dt>
								<dd>{trace.sourcePayloadId}</dd>
							</div>
							<div>
								<dt>Job</dt>
								<dd>{trace.processingJobId}</dd>
							</div>
							<div>
								<dt>Run</dt>
								<dd>{trace.collectionRunId ?? 'Run 미연결'}</dd>
							</div>
							<div>
								<dt>시도</dt>
								<dd>{trace.processingAttemptCount}회</dd>
							</div>
							<div>
								<dt>처리</dt>
								<dd>{trace.succeededItemCount}/{trace.itemCount}</dd>
							</div>
							<div>
								<dt>갱신</dt>
								<dd>{formatDateTime(trace.updatedAt)}</dd>
							</div>
						</dl>
						{#if trace.errorCode || trace.safeErrorSummary}<p class="error">
								{trace.errorCode ?? 'PROCESSING_ERROR'} · {trace.safeErrorSummary ??
									'안전한 오류 요약이 없습니다.'}
							</p>{/if}
					</article>{/each}
			</div>
		{:else}<p class="empty">표시할 수집 trace가 없습니다.</p>{/if}
		<Pagination
			page={traces.page}
			totalPages={traces.totalPages}
			totalElements={traces.totalElements}
			pageSize={traces.size}
			queryParam="sourceTracePage"
		/>
	{/if}
</section>

<style>
	section {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		padding: 18px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.heading p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.trace-list {
		display: grid;
		gap: 8px;
		padding: 14px;
	}
	article {
		padding: 12px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
	}
	.trace-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}
	.trace-head small {
		display: block;
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
		overflow-wrap: anywhere;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 6px;
		margin: 10px 0 0;
	}
	dl div {
		padding: 7px;
		background: var(--grayscale-50);
	}
	dt {
		color: var(--muted);
		font-size: var(--font-size-caption-sm);
	}
	dd {
		margin: 3px 0 0;
		font-size: var(--font-size-caption);
		overflow-wrap: anywhere;
	}
	.error {
		margin: 9px 0 0;
		color: var(--danger);
		font-size: var(--font-size-caption);
	}
	.empty {
		padding: 32px;
		color: var(--muted);
		text-align: center;
	}
	@media (max-width: 900px) {
		dl {
			grid-template-columns: repeat(3, 1fr);
		}
	}
</style>
