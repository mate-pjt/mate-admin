<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		newsCategories,
		newsCategoryLabel,
		newsStatuses,
		newsStatusBadge
	} from '$lib/features/news/domain/news';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	eyebrow="서비스 운영"
	title="메이트 소식"
	description="사용자 웹의 업데이트·공지 글을 작성하고 발행 상태를 관리합니다."
>
	{#snippet actions()}<a class="button primary" href={resolve('/news/new')}>새 소식 작성</a
		>{/snippet}
</PageHeader>

<form class="filters" method="GET">
	<label
		><span>상태</span><select name="status" value={data.query.status ?? ''}
			><option value="">전체 상태</option>{#each newsStatuses as status (status)}<option
					value={status}>{newsStatusBadge[status].label}</option
				>{/each}</select
		></label
	>
	<label
		><span>분류</span><select name="category" value={data.query.category ?? ''}
			><option value="">전체 분류</option>{#each newsCategories as category (category)}<option
					value={category}>{newsCategoryLabel[category]}</option
				>{/each}</select
		></label
	>
	<button class="button primary" type="submit">조회</button>
	<a class="button" href={resolve('/news')}>초기화</a>
</form>

{#if data.loadError}
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.page}
	<section class="panel">
		{#if data.page.items.length}
			<table aria-label="메이트 소식 목록">
				<thead>
					<tr><th>제목</th><th>분류</th><th>상태</th><th>최초 발행</th><th>최근 수정</th></tr>
				</thead>
				<tbody>
					{#each data.page.items as item (item.id)}
						<tr>
							<td>
								<a class="title-link" href={resolve(`/news/${item.id}`)}>{item.title}</a>
								<small>{item.summary}</small>
							</td>
							<td>{newsCategoryLabel[item.category]}</td>
							<td><StatusBadge {...newsStatusBadge[item.status]} compact /></td>
							<td>{formatDateTime(item.firstPublishedAt)}</td>
							<td>{formatDateTime(item.updatedAt)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<PageState
				title="조건에 맞는 소식이 없습니다."
				description="다른 상태나 분류를 고르거나 새 소식을 작성하세요."
			/>
		{/if}
		<Pagination
			page={data.page.page}
			totalPages={data.page.totalPages}
			totalElements={data.page.totalElements}
			pageSize={data.page.size}
		/>
	</section>
{/if}

<style>
	.button {
		padding: 8px 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
	}
	.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 8px;
		margin: 24px 0 12px;
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.filters label {
		display: grid;
		gap: 6px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.filters select {
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
	}
	.panel {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	table {
		width: 100%;
		min-width: 860px;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 13px 14px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		font-size: var(--font-size-body-sm);
	}
	th {
		background: var(--grayscale-50);
		color: var(--muted);
	}
	td small {
		display: block;
		margin-top: 5px;
		color: var(--muted);
	}
	.title-link {
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}
</style>
