<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { collectionOperationLabel } from '$lib/features/collection-runs/domain/collection-run-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	eyebrow="수집 운영"
	title="실패·재처리"
	description="실패한 원문 처리 Job과 item 실패 내역을 확인하고 안전하게 재처리합니다."
>
	{#snippet actions()}<button type="button" onclick={() => invalidateAll()}>새로고침</button
		>{/snippet}
</PageHeader>

{#if data.loadError}
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.jobs}
	<section class="panel">
		<div class="panel-header">
			<div>
				<h2>실패한 Job</h2>
				<p>현재 FAILED 상태인 Job만 표시합니다.</p>
			</div>
			<span>전체 {data.jobs.totalElements.toLocaleString('ko-KR')}건</span>
		</div>
		{#if data.jobs.items.length}
			<div class="table-region" role="region" aria-label="실패한 원문 처리 Job">
				<table>
					<thead
						><tr
							><th scope="col">Job</th><th scope="col">수집 실행</th><th scope="col">종류</th><th
								scope="col">시도</th
							><th scope="col">item 처리</th><th scope="col">마지막 처리</th><th scope="col"
								>실패 원인</th
							></tr
						></thead
					>
					<tbody
						>{#each data.jobs.items as job (job.id)}<tr>
								<td
									><a href={resolve(`/failed-jobs/${job.id}`)}>#{job.id}</a><StatusBadge
										label="실패"
										tone="danger"
									/></td
								>
								<td
									>{#if job.collectionRunId}<a
											href={resolve(`/collection-runs/${job.collectionRunId}`)}
											>#{job.collectionRunId}</a
										>{:else}—{/if}</td
								>
								<td>{collectionOperationLabel(job.payloadType)}</td>
								<td>{formatNumber(job.processingAttemptCount)}회</td>
								<td
									><span>{formatNumber(job.succeededItemCount)} 성공</span><span class="danger"
										>{formatNumber(job.failedItemCount)} 실패</span
									><span>{formatNumber(job.excludedItemCount)} 제외</span></td
								>
								<td>{formatDateTime(job.updatedAt)}</td>
								<td
									><details>
										<summary>내용 보기</summary>
										<p>{job.errorMessage ?? '실패 원인 없음'}</p>
									</details></td
								>
							</tr>{/each}</tbody
					>
				</table>
			</div>
			<Pagination
				page={data.jobs.page}
				totalPages={data.jobs.totalPages}
				totalElements={data.jobs.totalElements}
			/>
		{:else}<PageState
				title="실패한 Job이 없습니다."
				description="현재 재처리가 필요한 원문 처리 Job이 없습니다."
			/>{/if}
	</section>
{/if}

<style>
	button {
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.panel {
		margin-top: 24px;
		border: 1px solid var(--border);
		border-radius: 8px;
		overflow: hidden;
	}
	.panel-header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.panel-header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.panel-header > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 1040px;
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
	}
	td a {
		display: inline-block;
		margin-right: 8px;
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}
	td > span {
		display: block;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	td > span.danger {
		color: var(--danger);
	}
	summary {
		color: var(--danger);
		font-size: var(--font-size-caption);
		cursor: pointer;
	}
	details p {
		max-width: 260px;
		white-space: normal;
	}
</style>
