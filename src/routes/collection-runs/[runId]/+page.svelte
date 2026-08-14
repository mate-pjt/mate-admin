<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto, invalidateAll } from '$app/navigation';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import {
		collectionModeLabel,
		collectionRunStatusLabel,
		statusTone
	} from '$lib/features/collection-runs/domain/collection-run-labels';
	import {
		formatCollectionWindow,
		formatDateTime,
		formatDuration,
		formatNumber
	} from '$lib/ui/format';
	import OperationSummaryGrid from '$lib/features/collection-runs/ui/OperationSummaryGrid.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import ProcessingJobsTable from '$lib/features/collection-runs/ui/ProcessingJobsTable.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function goToFirstJobPage() {
		const runId = data.collectionRun?.id;
		if (!runId) return;

		const url = new URL(window.location.href);
		url.searchParams.delete('jobPage');
		const target = url.search
			? resolve(`/collection-runs/[runId]${url.search}` as `/collection-runs/[runId]?${string}`, {
					runId
				})
			: resolve('/collection-runs/[runId]', { runId });
		return goto(target);
	}
</script>

{#if data.loadError}
	<PageHeader eyebrow="수집 운영" title="수집 실행 상세" />
	<div class="state-wrap">
		<PageState
			title={data.loadError.title}
			description={data.loadError.description}
			actionLabel="다시 시도"
			onaction={() => invalidateAll()}
		/>
	</div>
{:else if data.collectionRun}
	<PageHeader
		eyebrow="수집 실행"
		title={`실행 #${data.collectionRun.id}`}
		description={data.collectionRun.key}
	>
		{#snippet actions()}
			<a class="secondary-button" href={resolve('/collection-runs')}>목록으로</a>
			<button class="secondary-button" type="button" onclick={() => invalidateAll()}
				>새로고침</button
			>
		{/snippet}
	</PageHeader>

	<section class="run-overview" aria-label="수집 실행 요약">
		<div class="status-block">
			<span>전체 상태</span>
			<StatusBadge
				label={collectionRunStatusLabel(data.collectionRun.status)}
				tone={statusTone(data.collectionRun.status)}
			/>
		</div>
		<dl>
			<div>
				<dt>수집 방식</dt>
				<dd>{collectionModeLabel(data.collectionRun.mode)}</dd>
			</div>
			<div>
				<dt>수집 시간 범위</dt>
				<dd>
					<time datetime={data.collectionRun.windowStart}>
						{formatCollectionWindow(data.collectionRun.windowStart, data.collectionRun.windowEnd)}
					</time>
				</dd>
			</div>
			<div>
				<dt>실행 시작</dt>
				<dd>
					<time datetime={data.collectionRun.startedAt}>
						{formatDateTime(data.collectionRun.startedAt)}
					</time>
				</dd>
			</div>
			<div>
				<dt>소요 시간</dt>
				<dd>{formatDuration(data.collectionRun.startedAt, data.collectionRun.completedAt)}</dd>
			</div>
		</dl>

		{#if data.collectionRun.errorMessage}
			<div class="run-error" role="alert">
				<strong>실행 실패 원인</strong>
				<p>{data.collectionRun.errorMessage}</p>
			</div>
		{/if}
	</section>

	<OperationSummaryGrid operations={data.collectionRun.operations} />

	<section class="jobs-panel" aria-labelledby="jobs-title">
		<div class="jobs-header">
			<div>
				<h2 id="jobs-title">원문 처리 Job</h2>
				<p>페이지별 원문 접수와 비동기 처리 결과입니다.</p>
			</div>
			<div class="job-totals" aria-label="Job 처리 집계">
				<span
					>전체 <strong>{formatNumber(data.collectionRun.jobSummary.totalJobCount)}</strong></span
				>
				<span
					>처리 중 <strong>{formatNumber(data.collectionRun.jobSummary.activeJobCount)}</strong
					></span
				>
				<span class:danger={data.collectionRun.jobSummary.failedJobCount > 0}>
					실패 <strong>{formatNumber(data.collectionRun.jobSummary.failedJobCount)}</strong>
				</span>
			</div>
		</div>

		<form class="job-filters" method="GET">
			<label>
				<span>Job 상태</span>
				<select name="jobStatus" value={data.jobQuery.status ?? ''}>
					<option value="">모든 상태</option>
					<option value="RECEIVED">접수</option>
					<option value="PROCESSING">처리 중</option>
					<option value="RETRY_WAIT">재시도 대기</option>
					<option value="PROCESSED">완료</option>
					<option value="PARTIALLY_PROCESSED">부분 처리</option>
					<option value="FAILED">실패</option>
				</select>
			</label>
			<button type="submit">조회</button>
			{#if data.jobQuery.status}
				<a href={resolve('/collection-runs/[runId]', { runId: data.collectionRun.id })}>
					필터 초기화
				</a>
			{/if}
		</form>

		{#if data.jobsLoadError}
			<PageState
				title={data.jobsLoadError.title}
				description={data.jobsLoadError.description}
				actionLabel="다시 시도"
				onaction={() => invalidateAll()}
			/>
		{:else if data.jobs && data.jobs.items.length > 0}
			<ProcessingJobsTable items={data.jobs.items} />
			<Pagination
				page={data.jobs.page}
				totalPages={data.jobs.totalPages}
				totalElements={data.jobs.totalElements}
				queryParam="jobPage"
			/>
		{:else if data.jobs && data.jobs.totalElements > 0}
			<PageState
				title="요청한 Job 페이지를 찾을 수 없습니다."
				description="데이터가 있는 첫 페이지로 이동해주세요."
				actionLabel="첫 페이지로"
				onaction={goToFirstJobPage}
			/>
		{:else if data.jobs}
			<PageState
				title={data.jobQuery.status ? '조건에 맞는 Job이 없습니다.' : '처리 Job이 없습니다.'}
				description={data.jobQuery.status
					? '필터를 초기화하거나 다른 상태를 선택해주세요.'
					: '이 실행에 원문 처리 Job이 연결되면 여기에 표시됩니다.'}
			/>
		{/if}
	</section>
{/if}

<style>
	.state-wrap {
		margin-top: 28px;
	}

	.secondary-button,
	.job-filters button,
	.job-filters a {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--grayscale-800);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}

	.secondary-button:hover,
	.job-filters a:hover {
		background: var(--grayscale-50);
	}

	.run-overview {
		margin-top: 24px;
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.status-block {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding-bottom: 16px;
		border-bottom: 1px solid var(--grayscale-100);
	}

	.status-block > span {
		font-weight: var(--font-weight-semibold);
	}

	.run-overview dl {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 16px;
		margin: 18px 0 0;
	}

	.run-overview dl div {
		display: grid;
		gap: 5px;
	}

	.run-overview dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.run-overview dd {
		margin: 0;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-medium);
	}

	.run-overview time {
		white-space: nowrap;
	}

	.run-error {
		margin-top: 18px;
		padding: 12px 14px;
		border-radius: 6px;
		background: #fff0f0;
		color: var(--danger);
	}

	.run-error strong {
		font-size: var(--font-size-body-sm);
	}

	.run-error p {
		margin: 5px 0 0;
		font-size: var(--font-size-caption);
		line-height: var(--line-height-140);
		white-space: pre-wrap;
	}

	.jobs-panel {
		margin-top: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		overflow: hidden;
	}

	.jobs-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 18px;
		padding: 18px;
		border-bottom: 1px solid var(--border);
	}

	.jobs-header h2 {
		margin: 0;
		font-size: var(--font-size-heading-9);
	}

	.jobs-header p {
		margin: 5px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}

	.job-totals {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.job-totals strong {
		color: var(--foreground);
	}

	.job-totals .danger,
	.job-totals .danger strong {
		color: var(--danger);
	}

	.job-filters {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--border);
		background: var(--grayscale-50);
	}

	.job-filters label {
		display: grid;
		gap: 5px;
	}

	.job-filters label span {
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}

	.job-filters select {
		min-width: 160px;
		height: 36px;
		padding: 0 30px 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
	}

	.job-filters button {
		border-color: var(--primary-400);
		background: var(--primary-400);
		color: var(--primary-foreground);
	}

	.job-filters button:hover {
		background: var(--primary-hover);
	}

	@media (max-width: 900px) {
		.run-overview dl {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 620px) {
		.run-overview dl {
			grid-template-columns: minmax(0, 1fr);
		}

		.jobs-header {
			flex-direction: column;
		}

		.job-filters {
			align-items: stretch;
			flex-wrap: wrap;
		}

		.job-filters label {
			width: 100%;
		}

		.job-filters select {
			width: 100%;
		}
	}
</style>
