<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import BidNoticeFilters from '$lib/features/bid-notices/ui/BidNoticeFilters.svelte';
	import BidNoticeTable from '$lib/features/bid-notices/ui/BidNoticeTable.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	eyebrow="데이터 조회"
	title="공고"
	description="적재된 나라장터 공고와 보강 상태를 조회합니다."
>
	{#snippet actions()}
		<button class="secondary" type="button" onclick={() => invalidateAll()}>새로고침</button>
	{/snippet}
</PageHeader>

<BidNoticeFilters query={data.query} />

{#if data.loadError}
	<section class="panel" aria-label="공고 조회 결과">
		<PageState
			title={data.loadError.title}
			description={data.loadError.description}
			actionLabel="다시 시도"
			onaction={() => invalidateAll()}
		/>
		<Pagination page={0} totalPages={1} totalElements={0} pageSize={data.query.size} />
	</section>
{:else if data.notices}
	<section class="panel" aria-labelledby="notice-list-title">
		<div class="panel-header">
			<h2 id="notice-list-title">공고 목록</h2>
			<span>전체 {data.notices.totalElements.toLocaleString('ko-KR')}건</span>
		</div>
		{#if data.notices.items.length}
			<BidNoticeTable items={data.notices.items} currentSearch={data.currentSearch} />
		{:else}
			<PageState
				title="조건에 맞는 공고가 없습니다."
				description="검색어나 마감일 조건을 바꿔보세요."
			/>
		{/if}
		<Pagination
			page={data.notices.page}
			totalPages={data.notices.totalPages}
			totalElements={data.notices.totalElements}
			pageSize={data.notices.size}
		/>
	</section>
{/if}

<style>
	.secondary,
	:global(.page-header-actions button) {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.panel {
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		overflow: hidden;
	}
	.panel-header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	.panel-header h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.panel-header span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
</style>
