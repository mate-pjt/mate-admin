<script lang="ts">
	import { resolve } from '$app/paths';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { ProcessingJob } from '../domain/collection-run';
	import {
		collectionOperationLabel,
		processingJobStatusLabel,
		statusTone
	} from '../domain/collection-run-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';

	let { items }: { items: ProcessingJob[] } = $props();

	const queryTypeLabels = {
		REGISTERED_AT: '등록일',
		BID_NOTICE_NO: '공고번호',
		CHANGED_AT: '변경일'
	} as const;
</script>

<section class="table-region" aria-label="원문 처리 Job 목록">
	<table>
		<caption class="visually-hidden">수집 실행에 포함된 원문 처리 Job</caption>
		<thead>
			<tr>
				<th scope="col">Job</th>
				<th scope="col">종류</th>
				<th scope="col">상태</th>
				<th scope="col">페이지</th>
				<th scope="col">시도</th>
				<th scope="col">item 처리</th>
				<th scope="col">마지막 처리</th>
				<th scope="col">실패 원인</th>
			</tr>
		</thead>
		<tbody>
			{#each items as job (job.id)}
				<tr>
					<td>
						{#if job.status === 'FAILED'}
							<a href={resolve(`/failed-jobs/${job.id}`)}>#{job.id}</a>
						{:else}
							<strong>#{job.id}</strong>
						{/if}
					</td>
					<td>
						<span>{collectionOperationLabel(job.payloadType)}</span>
						{#if job.queryType}
							<small>{queryTypeLabels[job.queryType]}</small>
						{/if}
					</td>
					<td>
						<StatusBadge
							label={processingJobStatusLabel(job.status)}
							tone={statusTone(job.status)}
						/>
					</td>
					<td>{job.pageNo ?? '—'}</td>
					<td>{formatNumber(job.processingAttemptCount)}회</td>
					<td>
						<div class="item-counts">
							<span><strong>{formatNumber(job.succeededItemCount)}</strong> 성공</span>
							<span class:danger={job.failedItemCount > 0}>
								<strong>{formatNumber(job.failedItemCount)}</strong> 실패
							</span>
							<span><strong>{formatNumber(job.excludedItemCount)}</strong> 제외</span>
						</div>
					</td>
					<td>
						<time datetime={job.processedAt ?? job.updatedAt}>
							{formatDateTime(job.processedAt ?? job.updatedAt)}
						</time>
						{#if job.nextRetryAt}
							<small>재시도 {formatDateTime(job.nextRetryAt)}</small>
						{/if}
					</td>
					<td>
						{#if job.errorMessage}
							<details>
								<summary>내용 보기</summary>
								<p>{job.errorMessage}</p>
							</details>
						{:else}
							<span class="muted">—</span>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</section>

<style>
	.table-region {
		max-width: 100%;
		overflow-x: auto;
	}

	table {
		width: 100%;
		min-width: 1080px;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 12px 14px;
		border-bottom: 1px solid var(--grayscale-100);
		text-align: left;
		vertical-align: middle;
		font-size: var(--font-size-body-sm);
	}

	th {
		background: var(--grayscale-50);
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
		white-space: nowrap;
	}

	tbody tr:last-child td {
		border-bottom: 0;
	}

	td > strong,
	td > a {
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}

	td > span,
	td > small,
	time {
		display: block;
		white-space: nowrap;
	}

	td > small {
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.item-counts {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 9px;
		white-space: nowrap;
	}

	.item-counts span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.item-counts strong {
		color: var(--foreground);
	}

	.item-counts .danger,
	.item-counts .danger strong {
		color: var(--danger);
	}

	details {
		max-width: 220px;
	}

	summary {
		width: fit-content;
		color: var(--danger);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}

	details p {
		margin: 8px 0 0;
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		line-height: var(--line-height-140);
		white-space: normal;
	}

	.muted {
		color: var(--muted);
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
</style>
