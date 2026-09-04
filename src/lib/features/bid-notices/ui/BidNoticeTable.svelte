<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import type { AdminBidNoticeSummary } from '../domain/bid-notice';
	import { bidNoticeDisplayName } from '../domain/bid-notice-classification';
	import {
		purchaseItemStatusLabel,
		purchaseItemStatusTone
	} from '../domain/bid-notice-purchase-item-labels';
	import BidNoticeQualityIssuePopover from './BidNoticeQualityIssuePopover.svelte';
	import {
		aValueStatusLabel,
		aValueStatusTone,
		adminBidNoticeBaseAmountPresentation,
		bidNoticeDataQualityLabel,
		bidNoticeDataQualityTone,
		bidNoticeStatusDescription,
		bidNoticeStatusLabel,
		bidTypeLabel,
		bidResultCompletenessLabel,
		bidResultCompletenessTone,
		collectedValueLabel,
		industryCollectionLabel,
		isBaseAmountCollectionTarget,
		isPurchaseItemCollectionTarget,
		lowerBoundRateValueLabel,
		participationRegionCollectionLabel,
		sectionCollectionStateLabel,
		sectionCollectionStatusTone,
		sourceValueLabel,
		valueAvailabilityLabel
	} from '../domain/bid-notice-labels';

	let {
		items,
		currentSearch = ''
	}: {
		items: AdminBidNoticeSummary[];
		currentSearch?: string;
	} = $props();
	let qualityPopover = $state<{
		rowKey: string;
		bidNoticeId: string;
		noticeName: string;
		anchorRect: DOMRect;
	} | null>(null);
	let dismissedStatusHelp = $state<string | null>(null);

	/** 상세 화면에서 같은 분류를 열고 다시 현재 목록 조건으로 돌아올 수 있는 주소를 만든다. */
	function detailHref(item: AdminBidNoticeSummary): string {
		const listHref = `${resolve('/bid-notices')}${currentSearch}`;
		const detailParams = new SvelteURLSearchParams();
		if (item.row.bidClsfcNo) detailParams.set('bidClsfcNo', item.row.bidClsfcNo);
		detailParams.set('returnTo', listHref);
		return `${resolve(`/bid-notices/${item.notice.id}`)}?${detailParams.toString()}`;
	}

	/** 같은 공고에 분류가 여러 개여도 선택한 행의 품질 문제만 열거나 닫는다. */
	function toggleQualityIssues(event: MouseEvent, item: AdminBidNoticeSummary): void {
		event.stopPropagation();
		if (qualityPopover?.rowKey === item.row.key) {
			qualityPopover = null;
			return;
		}
		qualityPopover = {
			rowKey: item.row.key,
			bidNoticeId: item.notice.id,
			noticeName: item.notice.noticeName,
			anchorRect: (event.currentTarget as HTMLButtonElement).getBoundingClientRect()
		};
	}

	/** 키보드 사용자가 Escape를 누르면 현재 행의 상태 설명만 닫는다. */
	function dismissStatusTooltip(event: KeyboardEvent, rowKey: string): void {
		if (event.key !== 'Escape') return;
		dismissedStatusHelp = rowKey;
		event.stopPropagation();
	}

	/** 분류가 여러 개인 공고만 제목 뒤에 해당 분류 번호를 붙인다. */
	function rowTitle(item: AdminBidNoticeSummary): string {
		return bidNoticeDisplayName(
			item.notice.noticeName,
			item.row.knownClassificationCount,
			item.row.bidClsfcNo
		);
	}

	const sourceDateTime = (value: string | null) => sourceValueLabel(value, formatDateTime);
	const collectionBadgeLabel = (
		prefix: string,
		state: AdminBidNoticeSummary['management']['displayState']['baseAmount'],
		lastSuccessfulLabel: string
	) => {
		if (state.status === 'SUCCEEDED') return lastSuccessfulLabel;
		if (state.freshness === 'STALE') {
			return `${lastSuccessfulLabel} · ${sectionCollectionStateLabel(state)}`;
		}
		return `${prefix} ${sectionCollectionStateLabel(state)}`;
	};
</script>

<!-- 상세 주소는 위 함수에서 애플리케이션의 기준 경로를 반영해 만든다. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
<div class="table-region" role="region" aria-label="공고 목록">
	<table>
		<caption class="visually-hidden">나라장터 공고 목록</caption>
		<thead>
			<tr>
				<th scope="col">공고</th>
				<th scope="col">상태</th>
				<th scope="col">사용자 공개</th>
				<th scope="col">업종</th>
				<th scope="col">발주처·지역</th>
				<th scope="col">금액</th>
				<th scope="col">입찰 일정</th>
				<th scope="col">보강 상태</th>
				<th scope="col">운영 점검</th>
			</tr>
		</thead>
		<tbody>
			{#each items as item (item.row.key)}
				{@const notice = item.notice}
				{@const title = rowTitle(item)}
				{@const baseAmount = adminBidNoticeBaseAmountPresentation(item.row, item.management)}
				{@const statusDescription = bidNoticeStatusDescription(notice.status)}
				{@const industryDisplay = industryCollectionLabel(
					item.management.licenseLimitStatus,
					item.representativeIndustry ? [item.representativeIndustry.name] : [],
					item.industryCount
				)}
				{@const regionDisplay = participationRegionCollectionLabel(
					notice.participationRegionStatus,
					notice.participationRegionDisplayName
				)}
				<tr id={`bid-notice-row-${item.row.key}`}>
					<td data-label="공고">
						<!-- 상세 화면에서 목록 필터로 돌아갈 수 있도록 현재 검색 조건을 보존한다. -->
						<a href={detailHref(item)}>{title}</a>
						<small>{notice.bidNtceNo}-{notice.bidNtceOrd} · {bidTypeLabel(notice.bidType)}</small>
					</td>
					<td data-label="상태">
						{#if statusDescription}
							<button
								type="button"
								class:dismissed={dismissedStatusHelp === item.row.key}
								class="status-help"
								aria-describedby={`notice-status-description-${item.row.key}`}
								onkeydown={(event) => dismissStatusTooltip(event, item.row.key)}
								onblur={() => (dismissedStatusHelp = null)}
							>
								<StatusBadge
									label={bidNoticeStatusLabel(notice.status)}
									tone={notice.status === 'CANCELLED' ? 'danger' : 'warning'}
								/>
								<span
									class="status-tooltip"
									role="tooltip"
									id={`notice-status-description-${item.row.key}`}>{statusDescription}</span
								>
							</button>
						{:else}
							<StatusBadge
								label={bidNoticeStatusLabel(notice.status)}
								tone={notice.status === 'REBID' ? 'warning' : 'success'}
							/>
						{/if}
					</td>
					<td data-label="사용자 공개">
						<StatusBadge
							label={item.management.userPublished ? '공개됨' : '공개 전'}
							tone={item.management.userPublished ? 'success' : 'warning'}
							compact
						/>
					</td>
					<td data-label="업종">
						<span
							>{collectedValueLabel(
								item.management.displayState.licenseLimit,
								industryDisplay
							)}</span
						>
						<small
							>낙찰하한율 {lowerBoundRateValueLabel(
								notice.lowerBoundRate,
								notice.lowerBoundRateStatus
							)}</small
						>
					</td>
					<td data-label="발주처·지역">
						<span>{sourceValueLabel(notice.noticeAgencyName)}</span>
						<small
							>{collectedValueLabel(
								item.management.displayState.participationRegion,
								regionDisplay
							)}</small
						>
					</td>
					<td data-label="금액">
						<span>{baseAmount.value}</span>
						{#if baseAmount.context}<small>{baseAmount.context}</small>{/if}
						<small
							>추정 {sourceValueLabel(
								notice.estimatedPrice,
								(value) => `${formatNumber(value)}원`
							)}</small
						>
						<small
							>예산금액/배정예산 {sourceValueLabel(
								notice.budgetAmount,
								(value) => `${formatNumber(value)}원`
							)}</small
						>
						<small
							>순공사비 {valueAvailabilityLabel(
								item.management.displayState.pureConstructionCostAvailability
							)}</small
						>
					</td>
					<td class="schedule" data-label="입찰 일정">
						<small>입찰 {sourceDateTime(notice.bidBeginAt)}</small>
						<strong>마감 {sourceDateTime(notice.bidCloseAt)}</strong>
						<small>개찰 {sourceDateTime(notice.openAt)}</small>
					</td>
					<td data-label="보강 상태">
						<div class="enrichment-badges">
							{#if isBaseAmountCollectionTarget(notice.bidType)}
								<StatusBadge
									label={baseAmount.context
										? `${baseAmount.value} · ${baseAmount.context}`
										: baseAmount.value}
									tone={baseAmount.tone}
									compact
								/>
								<StatusBadge
									label={collectionBadgeLabel(
										'A값',
										item.management.displayState.aValue,
										aValueStatusLabel(notice.aValueAcquisitionStatus)
									)}
									tone={item.management.displayState.aValue.status === 'SUCCEEDED'
										? aValueStatusTone(notice.aValueAcquisitionStatus)
										: sectionCollectionStatusTone(item.management.displayState.aValue.status)}
									compact
								/>
							{/if}
							{#if isPurchaseItemCollectionTarget(notice.bidType)}
								<StatusBadge
									label={collectionBadgeLabel(
										'품목',
										item.management.displayState.purchaseItem,
										purchaseItemStatusLabel(item.management.displayState.purchaseItemStatus)
									)}
									tone={item.management.displayState.purchaseItem.status === 'SUCCEEDED'
										? purchaseItemStatusTone(item.management.displayState.purchaseItemStatus)
										: sectionCollectionStatusTone(item.management.displayState.purchaseItem.status)}
									compact
								/>
							{/if}
							<StatusBadge
								label={collectionBadgeLabel(
									'결과',
									item.management.displayState.bidResult,
									bidResultCompletenessLabel(item.management.displayState.bidResultCompleteness)
								)}
								tone={item.management.displayState.bidResult.status === 'SUCCEEDED'
									? bidResultCompletenessTone(item.management.displayState.bidResultCompleteness)
									: sectionCollectionStatusTone(item.management.displayState.bidResult.status)}
								compact
							/>
						</div>
					</td>
					<td data-label="운영 점검">
						{#if item.management.qualityIssueCount > 0}
							<button
								type="button"
								class="quality-link"
								aria-expanded={qualityPopover?.rowKey === item.row.key}
								onclick={(event) => toggleQualityIssues(event, item)}
								aria-label={`${notice.noticeName} 품질 이슈 ${item.management.qualityIssueCount}건 보기`}
							>
								<StatusBadge
									label={bidNoticeDataQualityLabel(item.management.dataQualityStatus)}
									tone={bidNoticeDataQualityTone(item.management.dataQualityStatus)}
									compact
								/>
								<small>이슈 {item.management.qualityIssueCount}건 보기</small>
							</button>
						{:else}
							<StatusBadge
								label={bidNoticeDataQualityLabel(item.management.dataQualityStatus)}
								tone={bidNoticeDataQualityTone(item.management.dataQualityStatus)}
								compact
							/>
							<small>이슈 없음</small>
						{/if}
						<small
							>수집 {item.management.lastCollectedAt == null
								? '이력 없음'
								: formatDateTime(item.management.lastCollectedAt)}</small
						>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

{#if qualityPopover}
	<BidNoticeQualityIssuePopover
		bidNoticeId={qualityPopover.bidNoticeId}
		noticeName={qualityPopover.noticeName}
		anchorRect={qualityPopover.anchorRect}
		onclose={() => (qualityPopover = null)}
	/>
{/if}

<!-- eslint-enable svelte/no-navigation-without-resolve -->

<style>
	.table-region {
		max-width: 100%;
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 1660px;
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
		white-space: nowrap;
	}
	tbody tr:last-child td {
		border-bottom: 0;
	}
	td a {
		display: block;
		max-width: 340px;
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}
	td button.quality-link {
		display: grid;
		justify-items: start;
		width: fit-content;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-decoration: none;
		cursor: pointer;
	}
	td button.status-help {
		position: relative;
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		cursor: help;
	}
	.status-tooltip {
		display: none;
		width: min(280px, calc(100vw - 48px));
		margin-top: 8px;
		padding: 9px 10px;
		border-radius: 6px;
		background: var(--grayscale-900);
		color: var(--basic-white);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-regular);
		line-height: var(--line-height-140);
		text-align: left;
		white-space: normal;
	}
	.status-help:not(.dismissed):hover .status-tooltip,
	.status-help:not(.dismissed):focus-visible .status-tooltip {
		display: block;
	}
	td button.quality-link:hover small,
	td button.quality-link:focus-visible small {
		color: var(--primary-700);
		text-decoration: underline;
	}
	td span,
	td small {
		display: block;
	}
	.enrichment-badges {
		display: grid;
		justify-items: start;
		gap: 5px;
	}
	td.schedule {
		min-width: 190px;
	}
	td.schedule strong {
		display: block;
		margin: 4px 0;
		color: var(--danger);
		font-size: var(--font-size-body-sm);
	}
	td small {
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
	}
	@media (max-width: 760px) {
		.table-region {
			width: 100%;
			box-sizing: border-box;
			overflow: visible;
			background: var(--grayscale-50);
		}
		table,
		tbody,
		tr,
		td {
			display: block;
			width: 100%;
			box-sizing: border-box;
		}
		table {
			min-width: 0;
		}
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip: rect(0, 0, 0, 0);
		}
		thead tr,
		thead th {
			display: block;
			width: 1px;
			height: 1px;
			padding: 0;
			border: 0;
		}
		tbody {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			gap: 10px;
			padding: 10px;
		}
		tr {
			min-width: 0;
			padding: 14px;
			border: 1px solid var(--border);
			border-radius: 8px;
			background: var(--surface);
		}
		td {
			position: relative;
			padding: 10px 0 10px 96px;
			border-bottom: 1px solid var(--grayscale-100);
		}
		td::before {
			position: absolute;
			top: 10px;
			left: 0;
			width: 84px;
			content: attr(data-label);
			color: var(--grayscale-600);
			font-size: var(--font-size-caption);
			font-weight: var(--font-weight-semibold);
		}
		td:first-child {
			padding-top: 0;
		}
		td:first-child::before {
			top: 0;
		}
		td:last-child {
			padding-bottom: 0;
			border-bottom: 0;
		}
		td a {
			max-width: none;
			overflow-wrap: anywhere;
		}
		td button.status-help {
			display: block;
			width: 100%;
		}
		td :global(.status-badge) {
			max-width: 100%;
			height: auto;
			line-height: var(--line-height-140);
			white-space: normal;
			overflow-wrap: anywhere;
		}
		.status-tooltip {
			width: 100%;
			box-sizing: border-box;
		}
	}
</style>
