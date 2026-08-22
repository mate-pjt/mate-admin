<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidResultParticipantPage } from '../domain/bid-notice-result';
	import { sourceValueLabel } from '../domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';

	let {
		page,
		loadError,
		loading = false,
		onretry,
		onpagechange
	}: {
		page: BidResultParticipantPage | null;
		loadError: LoadError | null;
		loading?: boolean;
		onretry: () => void;
		onpagechange?: (page: number) => void;
	} = $props();
	const money = (value: number | null) =>
		sourceValueLabel(value, (provided) => `${formatNumber(provided)}원`);
</script>

<div class="participants" aria-busy={loading}>
	{#if loading}
		<PageState
			title="투찰 내역을 불러오는 중입니다."
			description="선택한 회차를 확인하고 있습니다."
		/>
	{:else if loadError}
		<PageState
			title={loadError.title}
			description={loadError.description}
			actionLabel="다시 시도"
			onaction={onretry}
		/>
	{:else if page}
		{#if page.items.length}
			<div class="table-region" role="region" aria-label="회차별 투찰 내역">
				<table>
					<caption class="visually-hidden">선택 회차 참가업체와 투찰 내역</caption>
					<thead>
						<tr>
							<th scope="col">순위</th><th scope="col">업체</th><th scope="col">대표자</th><th
								scope="col">투찰금액</th
							><th scope="col">투찰률</th><th scope="col">투찰시각</th>
						</tr>
					</thead>
					<tbody>
						{#each page.items as item, index (`${index}-${item.companyName}-${item.rank}`)}
							<tr>
								<td data-label="순위">{sourceValueLabel(item.rank)}</td>
								<td data-label="업체">{sourceValueLabel(item.companyName)}</td>
								<td data-label="대표자">{sourceValueLabel(item.ceoName)}</td>
								<td data-label="투찰금액">{money(item.bidAmount)}</td>
								<td data-label="투찰률">{sourceValueLabel(item.bidRate, (value) => `${value}%`)}</td
								>
								<td data-label="투찰시각">{sourceValueLabel(item.bidAt, formatDateTime)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<p class="empty">이 회차에 표시할 투찰 내역이 없습니다.</p>
		{/if}
		{#if onpagechange}
			<div class="local-pagination" aria-label="투찰 내역 페이지 이동">
				<button type="button" disabled={page.page <= 0} onclick={() => onpagechange(page.page - 1)}
					>이전</button
				>
				<span>{page.page + 1} / {Math.max(page.totalPages, 1)}페이지</span>
				<button type="button" disabled={!page.hasNext} onclick={() => onpagechange(page.page + 1)}
					>다음</button
				>
			</div>
		{:else if page.totalElements > 0}
			<Pagination
				page={page.page}
				totalPages={page.totalPages}
				totalElements={page.totalElements}
				pageSize={page.size}
				queryParam="participantPage"
			/>
		{/if}
	{/if}
</div>

<style>
	.participants {
		margin-top: 12px;
	}
	.table-region {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	table {
		width: 100%;
		min-width: 780px;
		border-collapse: collapse;
		font-size: var(--font-size-caption);
	}
	th,
	td {
		padding: 9px;
		border-bottom: 1px solid var(--grayscale-100);
		text-align: left;
	}
	th {
		background: var(--grayscale-50);
	}
	.empty {
		padding: 24px;
		background: var(--grayscale-50);
		color: var(--muted);
		text-align: center;
	}
	.local-pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		padding: 12px;
		font-size: var(--font-size-caption);
	}
	.local-pagination button {
		min-height: 32px;
		padding: 0 11px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		cursor: pointer;
	}
	.local-pagination button:disabled {
		cursor: default;
		opacity: 0.5;
	}
	@media (max-width: 680px) {
		.table-region {
			overflow: visible;
			border: 0;
		}
		table,
		tbody,
		tr,
		td {
			display: block;
			width: 100%;
			min-width: 0;
		}
		thead {
			display: none;
		}
		tr {
			margin-top: 8px;
			padding: 10px 12px;
			border: 1px solid var(--border);
			border-radius: 6px;
		}
		td {
			display: grid;
			grid-template-columns: 84px minmax(0, 1fr);
			gap: 8px;
			padding: 7px 0;
		}
		td::before {
			color: var(--muted);
			content: attr(data-label);
			font-weight: var(--font-weight-semibold);
		}
	}
</style>
