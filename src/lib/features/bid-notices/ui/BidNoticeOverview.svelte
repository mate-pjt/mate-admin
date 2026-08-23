<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidNoticeBaseAmountSection } from '../domain/bid-notice-base-amount';
	import type { BidNoticeDetail } from '../domain/bid-notice';
	import type { BidNoticeRelatedSlice } from '../domain/bid-notice-related';
	import { formatDateTime } from '$lib/ui/format';
	import { sourceValueLabel } from '../domain/bid-notice-labels';
	import BidNoticeAmountSection from './BidNoticeAmountSection.svelte';
	import BidNoticeEligibilitySection from './BidNoticeEligibilitySection.svelte';
	import BidNoticeJointSupplySection from './BidNoticeJointSupplySection.svelte';
	import BidNoticeProcedureSection from './BidNoticeProcedureSection.svelte';
	import BidNoticeRelatedNotices from './BidNoticeRelatedNotices.svelte';

	let {
		notice,
		baseAmounts,
		baseAmountsError,
		onbaseretry,
		relatedNotices,
		relatedNoticesError,
		relatedNoticesLoading,
		listHref,
		onrelatedretry
	}: {
		notice: BidNoticeDetail;
		baseAmounts: BidNoticeBaseAmountSection | null;
		baseAmountsError: LoadError | null;
		onbaseretry: () => void;
		relatedNotices: BidNoticeRelatedSlice | null;
		relatedNoticesError: LoadError | null;
		relatedNoticesLoading: boolean;
		listHref: string;
		onrelatedretry: () => void | Promise<void>;
	} = $props();
	const sourceDateTime = (value: string | null) => sourceValueLabel(value, formatDateTime);
	const isConstruction = $derived(notice.header.bidType === 'CONSTRUCTION');
</script>

<div class="overview-grid">
	<BidNoticeAmountSection
		amount={notice.amount}
		bidType={notice.header.bidType}
		expectedBidClsfcNo={notice.classificationContext.selectedBidClsfcNo}
		{baseAmounts}
		{baseAmountsError}
		{onbaseretry}
	/>
	<BidNoticeProcedureSection
		procedure={notice.procedure}
		referenceNumber={notice.header.referenceNumber}
	/>
	<section>
		<h2>발주 기관</h2>
		<dl>
			<div>
				<dt>공고기관</dt>
				<dd>{sourceValueLabel(notice.agencies.noticeAgencyName)}</dd>
			</div>
			<div>
				<dt>담당자</dt>
				<dd>
					{sourceValueLabel(notice.agencies.noticeAgencyOfficerName)} · {sourceValueLabel(
						notice.agencies.noticeAgencyOfficerPhone
					)}
				</dd>
			</div>
			<div>
				<dt>수요기관</dt>
				<dd>{sourceValueLabel(notice.agencies.demandAgencyName)}</dd>
			</div>
			{#if isConstruction}
				<div>
					<dt>공사 지역</dt>
					<dd>{sourceValueLabel(notice.agencies.orderingRegionName)}</dd>
				</div>
			{/if}
		</dl>
	</section>
	<section>
		<h2>입찰 일정</h2>
		<dl>
			<div>
				<dt>공고 게시</dt>
				<dd>{sourceDateTime(notice.schedule.noticePublishedAt)}</dd>
			</div>
			<div>
				<dt>자격 등록 마감</dt>
				<dd>{sourceDateTime(notice.schedule.bidQualificationRegistrationDeadlineAt)}</dd>
			</div>
			<div>
				<dt>입찰 시작</dt>
				<dd>{sourceDateTime(notice.schedule.bidBeginAt)}</dd>
			</div>
			<div>
				<dt>투찰 마감</dt>
				<dd>{sourceDateTime(notice.schedule.bidCloseAt)}</dd>
			</div>
			<div>
				<dt>개찰</dt>
				<dd>{sourceDateTime(notice.schedule.openAt)}</dd>
			</div>
		</dl>
	</section>
	<BidNoticeEligibilitySection eligibility={notice.eligibility} />
	<BidNoticeJointSupplySection jointSupply={notice.jointSupply} />
</div>

<BidNoticeRelatedNotices
	section={relatedNotices}
	loadError={relatedNoticesError}
	loading={relatedNoticesLoading}
	{listHref}
	onretry={onrelatedretry}
/>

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
