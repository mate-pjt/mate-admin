<script lang="ts">
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import type { LoadError } from '$lib/api/load-error';
	import type {
		BidNoticeResult,
		BidNoticeResultSection,
		BidResultParticipantPage
	} from '../domain/bid-notice-result';
	import {
		bidNoticeResultStatusLabel,
		bidNoticeResultStatusTone,
		bidResultCompletenessLabel,
		lastSuccessfulCollectionLabel,
		sectionCollectionReasonLabel,
		sectionCollectionStateLabel,
		sectionCollectionStatusTone,
		sectionFreshnessLabel,
		sourceValueLabel
	} from '../domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		section,
		loadError,
		participants,
		participantsError,
		onretry
	}: {
		section: BidNoticeResultSection | null;
		loadError: LoadError | null;
		participants: BidResultParticipantPage | null;
		participantsError: LoadError | null;
		onretry: () => void;
	} = $props();

	const selectedId = $derived(page.url.searchParams.get('bidResultId'));
	const money = (value: number | null) =>
		sourceValueLabel(value, (provided) => `${formatNumber(provided)}원`);
	const resultDateTime = (value: string | null) => sourceValueLabel(value, formatDateTime);
	function winnerLabel(result: BidNoticeResult): string {
		switch (result.resultStatus) {
			case 'AWARDED':
				return sourceValueLabel(result.winner?.companyName);
			case 'NOT_PUBLISHED':
				return bidNoticeResultStatusLabel(result.resultStatus);
			case 'OPENED':
			case 'AWARD_PENDING':
				return '낙찰자 결정 전';
			case 'UNSUCCESSFUL':
				return '유찰';
			case 'REBID':
				return '재입찰';
		}
	}
	function winningAmountLabel(result: BidNoticeResult): string {
		return result.resultStatus === 'AWARDED'
			? money(result.winner?.successfulBidAmount ?? null)
			: bidNoticeResultStatusLabel(result.resultStatus);
	}
	function resultHref(id: string): string {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		if (selectedId === id) {
			params.delete('bidResultId');
			params.delete('participantPage');
		} else {
			params.set('bidResultId', id);
			params.delete('participantPage');
		}
		return `?${params.toString()}`;
	}
</script>

{#if loadError}
	<PageState
		title={loadError.title}
		description={loadError.description}
		actionLabel="다시 시도"
		onaction={onretry}
	/>
{:else if section}
	<section class="results">
		<div class="heading">
			<div>
				<h2>개찰·낙찰</h2>
				<p>회차별 개찰 결과와 낙찰 정보를 확인합니다.</p>
			</div>
			<div class="heading-status">
				<StatusBadge
					label={sectionCollectionStateLabel(section.sectionCollectionState)}
					tone={sectionCollectionStatusTone(section.sectionCollectionState.status)}
					compact
				/>
				<strong>{section.results.length}회차</strong>
			</div>
		</div>
		{#if section.sectionCollectionState.status === 'FAILED' || section.sectionCollectionState.status === 'PARTIALLY_FAILED'}
			<div class="collection-notice" role="status">
				<strong>{sectionCollectionReasonLabel(section.sectionCollectionState.reasonCode)}</strong>
				{#if section.sectionCollectionState.freshness === 'STALE'}
					<span
						>마지막 정상 수집 {lastSuccessfulCollectionLabel(
							section.sectionCollectionState,
							formatDateTime
						)}</span
					>
				{:else}
					<span>{sectionFreshnessLabel(section.sectionCollectionState.freshness)}</span>
				{/if}
			</div>
		{/if}
		{#if section.completeness === 'NOT_PUBLISHED'}
			<div class="empty">
				<strong>{bidResultCompletenessLabel(section.completeness)}</strong>
				{#if section.noticeLevelState}
					<span>예정 개찰 {resultDateTime(section.noticeLevelState.plannedOpenAt)}</span>
				{/if}
			</div>
		{:else if section.completeness === 'NOT_EVALUATED'}
			<p class="empty">
				{sectionCollectionStateLabel(section.sectionCollectionState)} · {sectionCollectionReasonLabel(
					section.sectionCollectionState.reasonCode
				)}
			</p>
		{:else if section.results.length}
			<div class="result-list">
				{#each section.results as result (result.id)}
					<article>
						<div class="result-head">
							<div>
								<strong>{result.bidClsfcNo} · {result.rbidNo}</strong>
								<small>예정 {resultDateTime(result.plannedOpenAt)}</small>
								<small>실제 {resultDateTime(result.actualOpenAt)}</small>
							</div>
							<StatusBadge
								label={bidNoticeResultStatusLabel(result.resultStatus)}
								tone={bidNoticeResultStatusTone(result.resultStatus)}
								compact
							/>
						</div>
						<div class="summary">
							<span
								>참여 <strong
									>{sourceValueLabel(result.participantCount, (value) => `${value}개사`)}</strong
								></span
							>
							<span>낙찰자 <strong>{winnerLabel(result)}</strong></span>
							<span>낙찰금액 <strong>{winningAmountLabel(result)}</strong></span>
						</div>
						{#if result.openingResultMessage}<p>{result.openingResultMessage}</p>{/if}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a class="toggle" href={resultHref(result.id)}
							>{selectedId === result.id ? '참여업체 닫기' : '참여업체 보기'}</a
						>
						{#if selectedId === result.id}
							<div class="participants">
								{#if participantsError}<PageState
										title={participantsError.title}
										description={participantsError.description}
										actionLabel="다시 시도"
										onaction={onretry}
									/>
								{:else if participants}
									{#if participants.items.length}<div class="table-region">
											<table>
												<thead
													><tr
														><th>순위</th><th>업체</th><th>대표자</th><th>투찰금액</th><th
															>투찰률</th
														><th>투찰시각</th></tr
													></thead
												><tbody
													>{#each participants.items as item, index (`${index}-${item.companyName}-${item.rank}`)}<tr
															><td>{sourceValueLabel(item.rank)}</td><td
																>{sourceValueLabel(item.companyName)}</td
															><td>{sourceValueLabel(item.ceoName)}</td><td
																>{money(item.bidAmount)}</td
															><td>{sourceValueLabel(item.bidRate, (value) => `${value}%`)}</td><td
																>{sourceValueLabel(item.bidAt, formatDateTime)}</td
															></tr
														>{/each}</tbody
												>
											</table>
										</div>{:else}<p class="empty">참여업체가 없습니다.</p>{/if}
									<Pagination
										page={participants.page}
										totalPages={participants.totalPages}
										totalElements={participants.totalElements}
										pageSize={participants.size}
										queryParam="participantPage"
									/>
								{/if}
							</div>
						{/if}
					</article>
				{/each}
			</div>
		{:else}<p class="empty">표시할 개찰·낙찰 결과가 없습니다.</p>{/if}
	</section>
{/if}

<style>
	.results {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.heading,
	.result-head,
	.summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.heading-status,
	.collection-notice,
	.empty {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}
	.heading-status {
		justify-content: flex-end;
	}
	.collection-notice {
		justify-content: space-between;
		margin-top: 12px;
		padding: 10px 12px;
		border: 1px solid var(--warning-200, var(--border));
		background: var(--warning-50, var(--grayscale-50));
		font-size: var(--font-size-caption);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	p {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.heading p {
		margin: 3px 0 0;
	}
	.result-list {
		display: grid;
		gap: 10px;
		margin-top: 16px;
	}
	article {
		padding: 14px;
		border: 1px solid var(--grayscale-200);
		border-radius: 7px;
	}
	.result-head small {
		display: block;
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.summary {
		justify-content: flex-start;
		flex-wrap: wrap;
		margin-top: 12px;
		padding: 10px;
		background: var(--grayscale-50);
		font-size: var(--font-size-caption);
	}
	.toggle {
		display: inline-flex;
		margin-top: 12px;
		color: var(--primary-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.participants {
		margin-top: 12px;
		border-top: 1px solid var(--border);
		padding-top: 12px;
	}
	.table-region {
		overflow-x: auto;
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
		justify-content: center;
		padding: 32px 0;
		text-align: center;
	}
</style>
