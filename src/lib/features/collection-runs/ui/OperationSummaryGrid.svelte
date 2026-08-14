<script lang="ts">
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { CollectionRunOperationSummary } from '../domain/collection-run';
	import {
		collectionOperationLabel,
		collectionOperationStatusLabel,
		statusTone
	} from '../domain/collection-run-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';

	let { operations }: { operations: CollectionRunOperationSummary[] } = $props();
</script>

<section aria-labelledby="operation-summary-title">
	<div class="section-heading">
		<div>
			<h2 id="operation-summary-title">작업별 처리 상태</h2>
			<p>공고·면허 제한·참가 지역·기초 금액 수집 결과입니다.</p>
		</div>
		<span>시간은 Asia/Seoul 기준</span>
	</div>

	<div class="operation-grid">
		{#each operations as operation (operation.operation)}
			<article>
				<header>
					<div>
						<span class="operation-name">{collectionOperationLabel(operation.operation)}</span>
						<strong>{operation.operation}</strong>
					</div>
					<StatusBadge
						label={collectionOperationStatusLabel(operation.status)}
						tone={statusTone(operation.status)}
					/>
				</header>

				<dl>
					<div>
						<dt>원문 Job</dt>
						<dd>{formatNumber(operation.jobSummary.totalJobCount)}</dd>
					</div>
					<div>
						<dt>성공 item</dt>
						<dd>{formatNumber(operation.jobSummary.succeededItemCount)}</dd>
					</div>
					<div>
						<dt>실패 item</dt>
						<dd class:danger={operation.jobSummary.failedItemCount > 0}>
							{formatNumber(operation.jobSummary.failedItemCount)}
						</dd>
					</div>
					<div>
						<dt>제외 item</dt>
						<dd>{formatNumber(operation.jobSummary.excludedItemCount)}</dd>
					</div>
				</dl>

				<div class="timeline">
					<span>
						시작
						{#if operation.startedAt}
							<time datetime={operation.startedAt}>{formatDateTime(operation.startedAt)}</time>
						{:else}
							—
						{/if}
					</span>
					<span>
						완료
						{#if operation.completedAt}
							<time datetime={operation.completedAt}>{formatDateTime(operation.completedAt)}</time>
						{:else}
							—
						{/if}
					</span>
				</div>

				{#if operation.errorMessage}
					<details>
						<summary>실패 원인 확인</summary>
						<p>{operation.errorMessage}</p>
						{#if operation.errorCode}<code>{operation.errorCode}</code>{/if}
					</details>
				{/if}
			</article>
		{/each}
	</div>
</section>

<style>
	section {
		margin-top: 20px;
	}

	.section-heading {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 12px;
	}

	h2 {
		margin: 0;
		font-size: var(--font-size-heading-9);
	}

	.section-heading p {
		margin: 5px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}

	.section-heading > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.operation-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	article {
		min-width: 0;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	header > div {
		display: grid;
		gap: 3px;
	}

	.operation-name {
		font-weight: var(--font-weight-semibold);
	}

	header strong {
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: var(--font-size-caption-sm);
		font-weight: var(--font-weight-medium);
	}

	dl {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		margin: 18px 0 0;
	}

	dl div {
		display: grid;
		gap: 5px;
	}

	dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	dd {
		margin: 0;
		font-weight: var(--font-weight-semibold);
	}

	dd.danger {
		color: var(--danger);
	}

	.timeline {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--grayscale-100);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	details {
		margin-top: 12px;
		padding: 10px 12px;
		border-radius: 6px;
		background: #fff7f7;
		color: var(--danger);
		font-size: var(--font-size-caption);
	}

	summary {
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}

	details p {
		margin: 8px 0 0;
		line-height: var(--line-height-140);
		white-space: pre-wrap;
	}

	details code {
		display: block;
		margin-top: 6px;
	}

	@media (max-width: 980px) {
		.operation-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 560px) {
		.section-heading {
			align-items: flex-start;
			flex-direction: column;
		}

		dl {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 14px;
		}
	}
</style>
