<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import type { AdminBidNoticeSummary } from '../domain/bid-notice';
	import BidNoticeQualityIssuePopover from './BidNoticeQualityIssuePopover.svelte';
	import {
		aValueStatusLabel,
		aValueStatusTone,
		baseAmountStatusLabel,
		baseAmountStatusTone,
		bidNoticeDataQualityLabel,
		bidNoticeDataQualityTone,
		bidNoticeStatusLabel,
		bidTypeLabel,
		enrichmentStatusLabel,
		isBaseAmountCollectionTarget,
		missingBasePriceLabel
	} from '../domain/bid-notice-labels';

	let {
		items,
		currentSearch = ''
	}: {
		items: AdminBidNoticeSummary[];
		currentSearch?: string;
	} = $props();
	let qualityPopover = $state<{
		bidNoticeId: string;
		noticeName: string;
		anchorRect: DOMRect;
	} | null>(null);

	function detailHref(id: string): string {
		const listHref = `${resolve('/bid-notices')}${currentSearch}`;
		const detailParams = new SvelteURLSearchParams();
		detailParams.set('returnTo', listHref);
		return `${resolve(`/bid-notices/${id}`)}?${detailParams.toString()}`;
	}

	function toggleQualityIssues(event: MouseEvent, item: AdminBidNoticeSummary): void {
		event.stopPropagation();
		if (qualityPopover?.bidNoticeId === item.notice.id) {
			qualityPopover = null;
			return;
		}
		qualityPopover = {
			bidNoticeId: item.notice.id,
			noticeName: item.notice.noticeName,
			anchorRect: (event.currentTarget as HTMLButtonElement).getBoundingClientRect()
		};
	}
</script>

<!-- 링크 helper 내부에서 SvelteKit resolve()로 경로를 생성한다. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
<div class="table-region" role="region" aria-label="공고 목록">
	<table>
		<caption class="visually-hidden">나라장터 공고 목록</caption>
		<thead>
			<tr>
				<th scope="col">공고</th>
				<th scope="col">상태</th>
				<th scope="col">업종</th>
				<th scope="col">발주처·지역</th>
				<th scope="col">금액</th>
				<th scope="col">입찰 일정</th>
				<th scope="col">보강 상태</th>
				<th scope="col">운영 점검</th>
			</tr>
		</thead>
		<tbody>
			{#each items as item (item.notice.id)}
				{@const notice = item.notice}
				<tr>
					<td>
						<!-- 상세 화면에서 목록 필터로 돌아갈 수 있도록 현재 검색 조건을 보존한다. -->
						<a href={detailHref(notice.id)}>{notice.noticeName}</a>
						<small>{notice.bidNtceNo}-{notice.bidNtceOrd} · {bidTypeLabel(notice.bidType)}</small>
					</td>
					<td
						><StatusBadge
							label={bidNoticeStatusLabel(notice.status)}
							tone={notice.status === 'CANCELLED'
								? 'danger'
								: notice.status === 'MODIFIED' || notice.status === 'REBID'
									? 'warning'
									: 'success'}
						/></td
					>
					<td>
						<span>{item.industryDisplayName ?? '—'}</span>
						<small
							>낙찰하한율 {notice.lowerBoundRate == null ? '—' : `${notice.lowerBoundRate}%`}</small
						>
					</td>
					<td>
						<span>{notice.noticeAgencyName ?? '—'}</span>
						<small>{item.regionDisplayName ?? notice.demandAgencyName ?? '지역 정보 없음'}</small>
					</td>
					<td>
						<span
							>{!isBaseAmountCollectionTarget(notice.bidType)
								? '기초금액 수집 비대상'
								: notice.basePrice == null
									? missingBasePriceLabel(notice.baseAmountPublicationStatus)
									: `${formatNumber(notice.basePrice)}원`}</span
						>
						<small
							>추정 {notice.estimatedPrice == null
								? '—'
								: `${formatNumber(notice.estimatedPrice)}원`}</small
						>
					</td>
					<td class="schedule">
						<small>입찰 {formatDateTime(notice.bidBeginAt)}</small>
						<strong>마감 {formatDateTime(notice.bidCloseAt)}</strong>
						<small>개찰 {formatDateTime(notice.openAt)}</small>
					</td>
					<td>
						<div class="enrichment-badges">
							{#if isBaseAmountCollectionTarget(notice.bidType)}
								<StatusBadge
									label={baseAmountStatusLabel(notice.baseAmountPublicationStatus)}
									tone={baseAmountStatusTone(notice.baseAmountPublicationStatus)}
									compact
								/>
								<StatusBadge
									label={aValueStatusLabel(notice.aValueAcquisitionStatus)}
									tone={aValueStatusTone(notice.aValueAcquisitionStatus)}
									compact
								/>
							{:else}
								<StatusBadge label="기초금액·A값 수집 비대상" tone="neutral" compact />
							{/if}
						</div>
						<small class:failed={notice.participationRegionStatus === 'FETCH_FAILED'}
							>{notice.participationRegionDisplayName ?? '참가 지역 확인 중'} ·
							{enrichmentStatusLabel(notice.participationRegionStatus)}</small
						>
					</td>
					<td>
						{#if item.management.qualityIssueCount > 0}
							<button
								type="button"
								class="quality-link"
								aria-expanded={qualityPopover?.bidNoticeId === notice.id}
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
						<small>수집 {formatDateTime(item.management.lastCollectedAt)}</small>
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
		min-width: 1560px;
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
	td small.failed {
		color: var(--danger);
		font-weight: var(--font-weight-semibold);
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
	}
</style>
