<script lang="ts">
	import { resolve } from '$app/paths';
	import { hasPermission } from '$lib/features/auth/domain/admin-session';
	import { goto, invalidateAll } from '$app/navigation';
	import CollectionRunTable from '$lib/features/collection-runs/ui/CollectionRunTable.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function goToFirstPage() {
		const url = new URL(window.location.href);
		url.searchParams.delete('page');
		const target = url.search
			? resolve(`/collection-runs${url.search}` as `/collection-runs?${string}`)
			: resolve('/collection-runs');
		return goto(target);
	}
</script>

<PageHeader
	eyebrow="수집 운영"
	title="수집 실행"
	description="수집 시간 범위와 작업별 진행 상태, 처리 결과를 확인합니다."
>
	{#snippet actions()}
		{#if hasPermission(data.adminSession, 'COLLECTION_RUN_READ')}<a
				class="coverage-entry"
				href={resolve('/collection-coverage')}>수집 범위 현황 보기</a
			>{/if}
		<button class="refresh-button" type="button" onclick={() => invalidateAll()}>새로고침</button>
	{/snippet}
</PageHeader>

<form class="filters" method="GET">
	<label>
		<span>전체 상태</span>
		<select name="status" value={data.query.status ?? ''}>
			<option value="">모든 상태</option>
			<option value="RUNNING">수집 중</option>
			<option value="COMPLETED">완료</option>
			<option value="PARTIALLY_FAILED">부분 실패</option>
			<option value="FAILED">실패</option>
		</select>
	</label>
	<button type="submit">조회</button>
	{#if data.query.status}
		<a href={resolve('/collection-runs')}>필터 초기화</a>
	{/if}
</form>

{#if data.loadError}
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.collectionRuns}
	<section class="data-panel" aria-labelledby="collection-runs-title">
		<div class="panel-header">
			<div>
				<h2 id="collection-runs-title">실행 목록</h2>
				<p>시간은 Asia/Seoul 기준으로 표시됩니다.</p>
			</div>
			<span>전체 {data.collectionRuns.totalElements.toLocaleString('ko-KR')}건</span>
		</div>

		{#if data.collectionRuns.items.length > 0}
			<CollectionRunTable items={data.collectionRuns.items} />
			<Pagination
				page={data.collectionRuns.page}
				totalPages={data.collectionRuns.totalPages}
				totalElements={data.collectionRuns.totalElements}
			/>
		{:else if data.collectionRuns.totalElements > 0}
			<PageState
				title="요청한 페이지를 찾을 수 없습니다."
				description="데이터가 있는 첫 페이지로 이동해주세요."
				actionLabel="첫 페이지로"
				onaction={goToFirstPage}
			/>
		{:else}
			<PageState
				title={data.query.status ? '조건에 맞는 실행이 없습니다.' : '아직 수집 실행이 없습니다.'}
				description={data.query.status
					? '필터를 초기화하거나 다른 상태를 선택해주세요.'
					: '첫 수집이 시작되면 실행 상태가 여기에 표시됩니다.'}
			/>
		{/if}
	</section>
{/if}

<style>
	.coverage-entry {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 8px 12px;
	}
	.refresh-button,
	.filters button,
	.filters a {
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

	.filters button {
		border-color: var(--primary-400);
		background: var(--primary-400);
		color: var(--primary-foreground);
	}

	.refresh-button:hover,
	.filters a:hover {
		background: var(--grayscale-50);
	}

	.filters button:hover {
		background: var(--primary-hover);
	}

	.filters {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		margin: 24px 0 12px;
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.filters label {
		display: grid;
		gap: 6px;
	}

	.filters label span {
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}

	.filters select {
		min-width: 150px;
		height: 36px;
		padding: 0 30px 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--foreground);
	}

	.data-panel {
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		overflow: hidden;
	}

	.panel-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 20px;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}

	.panel-header h2 {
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

	@media (max-width: 560px) {
		.filters {
			align-items: stretch;
			flex-wrap: wrap;
		}

		.filters label {
			width: 100%;
		}

		.filters select {
			width: 100%;
		}
	}
</style>
