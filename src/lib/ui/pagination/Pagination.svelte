<script lang="ts">
	import { page as currentPage } from '$app/state';

	let {
		page,
		totalPages,
		totalElements,
		pageSize = 20,
		queryParam = 'page'
	}: {
		page: number;
		totalPages: number;
		totalElements: number;
		pageSize?: number;
		queryParam?: string;
	} = $props();

	const displayTotalPages = $derived(Math.max(totalPages, 1));
	const displayPage = $derived(Math.min(Math.max(page, 0), displayTotalPages - 1));
	const pageItems = $derived(buildPageItems(displayPage, displayTotalPages));

	function pageHref(targetPage: number): string {
		const url = new URL(currentPage.url);
		url.searchParams.set(queryParam, String(targetPage));
		return `${url.pathname}${url.search}`;
	}

	function buildPageItems(
		currentPage: number,
		pageCount: number
	): Array<number | 'left-gap' | 'right-gap'> {
		if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index);

		const items: Array<number | 'left-gap' | 'right-gap'> = [0];
		const start = Math.max(1, currentPage - 2);
		const end = Math.min(pageCount - 2, currentPage + 2);

		if (start > 1) items.push('left-gap');
		for (let index = start; index <= end; index += 1) items.push(index);
		if (end < pageCount - 2) items.push('right-gap');
		items.push(pageCount - 1);

		return items;
	}
</script>

<nav class="pagination" aria-label="페이지 이동">
	<span class="summary"
		>전체 {totalElements.toLocaleString('ko-KR')}건 · 페이지당 {pageSize.toLocaleString(
			'ko-KR'
		)}개</span
	>
	<div class="page-actions">
		{#if displayPage > 0}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={pageHref(displayPage - 1)} aria-label="이전 페이지">이전</a>
		{:else}
			<span class="disabled">이전</span>
		{/if}
		<div class="page-numbers">
			{#each pageItems as item (item)}
				{#if typeof item === 'number'}
					{#if item === displayPage}
						<span class="current" aria-current="page" aria-label={`${item + 1}페이지`}
							>{item + 1}</span
						>
					{:else}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a href={pageHref(item)} aria-label={`${item + 1}페이지`}>{item + 1}</a>
					{/if}
				{:else}
					<span class="gap" aria-hidden="true">…</span>
				{/if}
			{/each}
		</div>
		{#if displayPage + 1 < displayTotalPages}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={pageHref(displayPage + 1)} aria-label="다음 페이지">다음</a>
		{:else}
			<span class="disabled">다음</span>
		{/if}
	</div>
</nav>

<style>
	.pagination {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 16px;
		border-top: 1px solid var(--border);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.page-actions,
	.page-numbers {
		display: flex;
		align-items: center;
		gap: 5px;
	}

	a {
		display: inline-flex;
		min-width: 30px;
		min-height: 30px;
		align-items: center;
		justify-content: center;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--grayscale-800);
		font-weight: var(--font-weight-semibold);
	}

	a:hover {
		background: var(--grayscale-50);
	}

	.disabled {
		display: inline-flex;
		min-height: 30px;
		align-items: center;
		padding-inline: 10px;
		color: var(--grayscale-500);
	}

	.current {
		display: inline-flex;
		min-width: 30px;
		min-height: 30px;
		align-items: center;
		justify-content: center;
		border-radius: 6px;
		background: var(--primary);
		color: var(--primary-foreground);
		font-weight: var(--font-weight-bold);
	}

	.gap {
		padding-inline: 3px;
		color: var(--grayscale-500);
	}

	@media (max-width: 680px) {
		.pagination {
			align-items: stretch;
			flex-direction: column;
		}
		.summary {
			text-align: center;
		}
		.page-actions {
			justify-content: center;
		}
	}
</style>
