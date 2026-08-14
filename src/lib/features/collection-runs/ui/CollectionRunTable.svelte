<script lang="ts">
	import { resolve } from '$app/paths';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { CollectionRunSummary } from '../domain/collection-run';
	import {
		collectionModeLabel,
		collectionRunStatusLabel,
		statusTone
	} from '../domain/collection-run-labels';
	import { formatCollectionWindow, formatDateTime, formatNumber } from '$lib/ui/format';
	import OperationStatusList from './OperationStatusList.svelte';

	let { items, caption = '수집 실행 목록' }: { items: CollectionRunSummary[]; caption?: string } =
		$props();
</script>

<section class="table-region" aria-label={caption}>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				<th scope="col">실행</th>
				<th scope="col">수집 범위</th>
				<th scope="col">전체 상태</th>
				<th scope="col">작업 상태</th>
				<th scope="col">Job 결과</th>
				<th scope="col">시작 시각</th>
			</tr>
		</thead>
		<tbody>
			{#each items as run (run.id)}
				<tr>
					<td>
						<a class="run-link" href={resolve(`/collection-runs/${run.id}`)}>#{run.id}</a>
						<span class="run-mode">{collectionModeLabel(run.mode)}</span>
					</td>
					<td>
						<time datetime={run.windowStart}>
							{formatCollectionWindow(run.windowStart, run.windowEnd)}
						</time>
					</td>
					<td>
						<StatusBadge
							label={collectionRunStatusLabel(run.status)}
							tone={statusTone(run.status)}
						/>
					</td>
					<td><OperationStatusList operations={run.operations} /></td>
					<td>
						<div class="counts">
							<span>
								<strong>{formatNumber(run.jobSummary.processedJobCount)}</strong> 성공
							</span>
							<span class:active={run.jobSummary.activeJobCount > 0}>
								<strong>{formatNumber(run.jobSummary.activeJobCount)}</strong> 처리 중
							</span>
							<span class:warning={run.jobSummary.partiallyProcessedJobCount > 0}>
								<strong>{formatNumber(run.jobSummary.partiallyProcessedJobCount)}</strong> 부분 처리
							</span>
							<span class:failed={run.jobSummary.failedJobCount > 0}>
								<strong>{formatNumber(run.jobSummary.failedJobCount)}</strong> 실패
							</span>
						</div>
					</td>
					<td>
						<time datetime={run.startedAt}>{formatDateTime(run.startedAt)}</time>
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
		min-width: 1000px;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 13px 16px;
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

	tbody tr:hover {
		background: color-mix(in srgb, var(--primary-100) 35%, var(--basic-white));
	}

	.run-link {
		display: block;
		width: fit-content;
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 3px;
	}

	.run-link:hover {
		text-decoration-color: currentColor;
	}

	.run-mode {
		display: block;
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	time {
		color: var(--grayscale-700);
		white-space: nowrap;
	}

	.counts {
		display: grid;
		grid-template-columns: repeat(2, max-content);
		gap: 4px 10px;
		white-space: nowrap;
	}

	.counts span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.counts strong {
		color: var(--foreground);
		font-size: var(--font-size-body-sm);
	}

	.counts .active,
	.counts .active strong {
		color: var(--primary-700);
	}

	.counts .warning,
	.counts .warning strong {
		color: var(--warning);
	}

	.counts .failed,
	.counts .failed strong {
		color: var(--danger);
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
