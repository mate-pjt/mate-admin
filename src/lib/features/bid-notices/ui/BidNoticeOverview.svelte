<script lang="ts">
	import type { BidNoticeDetail } from '../domain/bid-notice';
	import {
		aValueStatusLabel,
		aValueStatusTone,
		baseAmountStatusLabel,
		baseAmountStatusTone,
		contractMethodLabel,
		enrichmentStatusLabel,
		regionMappingStatusLabel,
		regionMappingStatusTone
	} from '../domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let { notice }: { notice: BidNoticeDetail } = $props();
	const money = (value: number | null) => (value == null ? '—' : `${formatNumber(value)}원`);
	const isConstruction = $derived(notice.header.bidType === 'CONSTRUCTION');
	const industryDisplay = $derived.by(() => {
		const names = notice.eligibility.industries.map((item) => item.name);
		if (names.length) return names.join(', ');
		if (notice.eligibility.licenseLimitStatus === 'FETCH_FAILED') return '업종 정보 수집 실패';
		if (notice.eligibility.licenseLimitStatus === 'UNKNOWN') return '업종 정보 수집 전';
		if (
			notice.eligibility.licenseLimitStatus === 'NO_ROWS' ||
			!notice.eligibility.isIndustryRestricted
		)
			return '업종 제한 없음';
		return '업종 정보 확인 필요';
	});
</script>

<div class="overview-grid">
	<section>
		<h2>입찰 금액</h2>
		<dl>
			<div>
				<dt>배정예산</dt>
				<dd>{money(notice.amount.budgetAmount)}</dd>
			</div>
			<div>
				<dt>추정가격</dt>
				<dd>{money(notice.amount.estimatedPrice)}</dd>
			</div>
			{#if isConstruction}
				<div>
					<dt>기초금액</dt>
					<dd class="value-status">
						<span>{money(notice.amount.basePrice)}</span><StatusBadge
							label={baseAmountStatusLabel(notice.amount.baseAmountPublicationStatus)}
							tone={baseAmountStatusTone(notice.amount.baseAmountPublicationStatus)}
							compact
						/>
					</dd>
				</div>
				<div>
					<dt>A값 상태</dt>
					<dd>
						<StatusBadge
							label={aValueStatusLabel(notice.amount.aValueAcquisitionStatus)}
							tone={aValueStatusTone(notice.amount.aValueAcquisitionStatus)}
							compact
						/>
					</dd>
				</div>
				<div>
					<dt>순공사비</dt>
					<dd>{money(notice.amount.pureConstructionCost)}</dd>
				</div>
			{/if}
			<div>
				<dt>낙찰하한율</dt>
				<dd>{notice.amount.lowerBoundRate == null ? '—' : `${notice.amount.lowerBoundRate}%`}</dd>
			</div>
		</dl>
	</section>
	<section>
		<h2>발주 기관</h2>
		<dl>
			<div>
				<dt>공고기관</dt>
				<dd>{notice.agencies.noticeAgencyName ?? '—'}</dd>
			</div>
			<div>
				<dt>담당자</dt>
				<dd>
					{notice.agencies.noticeAgencyOfficerName ?? '—'} · {notice.agencies
						.noticeAgencyOfficerPhone ?? '연락처 없음'}
				</dd>
			</div>
			<div>
				<dt>수요기관</dt>
				<dd>{notice.agencies.demandAgencyName ?? '—'}</dd>
			</div>
			{#if isConstruction}
				<div>
					<dt>공사 지역</dt>
					<dd>{notice.agencies.orderingRegionName ?? '원문 지역 정보 없음'}</dd>
				</div>
			{/if}
		</dl>
	</section>
	<section>
		<h2>입찰 일정</h2>
		<dl>
			<div>
				<dt>공고 게시</dt>
				<dd>{formatDateTime(notice.schedule.noticePublishedAt)}</dd>
			</div>
			<div>
				<dt>자격 등록 마감</dt>
				<dd>{formatDateTime(notice.schedule.bidQualificationRegistrationDeadlineAt)}</dd>
			</div>
			<div>
				<dt>입찰 시작</dt>
				<dd>{formatDateTime(notice.schedule.bidBeginAt)}</dd>
			</div>
			<div>
				<dt>투찰 마감</dt>
				<dd>{formatDateTime(notice.schedule.bidCloseAt)}</dd>
			</div>
			<div>
				<dt>개찰</dt>
				<dd>{formatDateTime(notice.schedule.openAt)}</dd>
			</div>
		</dl>
	</section>
	<section>
		<h2>참여 자격</h2>
		<dl>
			<div>
				<dt>입찰 방식</dt>
				<dd>{notice.eligibility.bidMethod ?? '—'}</dd>
			</div>
			<div>
				<dt>계약 방식</dt>
				<dd>
					{notice.eligibility.contractMethod
						? contractMethodLabel(notice.eligibility.contractMethod)
						: '원문 정보 확인 필요'}
				</dd>
			</div>
			<div>
				<dt>참가 지역</dt>
				<dd>
					{notice.eligibility.participationRegionDisplayName ??
						enrichmentStatusLabel(notice.eligibility.participationRegionStatus)}
				</dd>
			</div>
			<div>
				<dt>업종</dt>
				<dd>{industryDisplay}</dd>
			</div>
		</dl>
		{#if notice.eligibility.participationRegions.length}
			<div class="region-list">
				{#each notice.eligibility.participationRegions as region (`${region.rawRegionName}-${region.mappingStatus}`)}
					<span
						>{region.name}<StatusBadge
							label={regionMappingStatusLabel(region.mappingStatus)}
							tone={regionMappingStatusTone(region.mappingStatus)}
							compact
						/></span
					>
				{/each}
			</div>
		{/if}
	</section>
</div>

<style>
	.overview-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	section {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--font-size-body);
	}
	dl {
		margin: 0;
	}
	dl div {
		display: grid;
		grid-template-columns: minmax(120px, 0.7fr) minmax(0, 1.3fr);
		gap: 14px;
		padding: 10px 0;
		border-top: 1px solid var(--grayscale-100);
	}
	dl div:first-child {
		border-top: 0;
	}
	dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dd {
		min-width: 0;
		margin: 0;
		font-size: var(--font-size-body-sm);
		overflow-wrap: anywhere;
	}
	.value-status,
	.region-list span {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}
	.region-list {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
	}
	.region-list span {
		padding: 7px 9px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
		font-size: var(--font-size-caption);
	}
	@media (max-width: 760px) {
		.overview-grid {
			grid-template-columns: 1fr;
		}
		dl div {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
