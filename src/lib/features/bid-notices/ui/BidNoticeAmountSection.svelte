<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidNoticeBaseAmountSection } from '../domain/bid-notice-base-amount';
	import type { BidNoticeAmount, BidType } from '../domain/bid-notice';
	import {
		aValueStatusLabel,
		availableValueLabel,
		collectedValueLabel,
		lastSuccessfulCollectionLabel,
		lowerBoundRateValueLabel,
		sectionCollectionStateLabel,
		sectionCollectionStatusTone,
		sourceValueLabel,
		valueAvailabilityLabel,
		valueAvailabilityTone
	} from '../domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		amount,
		bidType,
		expectedBidClsfcNo,
		baseAmounts,
		baseAmountsError,
		onbaseretry
	}: {
		amount: BidNoticeAmount;
		bidType: BidType;
		expectedBidClsfcNo: string | null;
		baseAmounts: BidNoticeBaseAmountSection | null;
		baseAmountsError: LoadError | null;
		onbaseretry: () => void;
	} = $props();
	const isConstruction = $derived(bidType === 'CONSTRUCTION');
	const budgetAmountLabel = $derived(isConstruction ? '예산금액' : '배정예산금액');
	const money = (value: number | null) =>
		sourceValueLabel(value, (provided) => `${formatNumber(provided)}원`);
	const availableMoney = (
		value: number | null,
		availability: BidNoticeAmount['projectAmountAvailability']
	) => availableValueLabel(availability, value, (provided) => `${formatNumber(provided)}원`);
	/** 상세이 기대한 분류/NOTICE scope와 응답 echo·금액 행 identity가 모두 일치하는지 검증한다. */
	const baseAmountIdentityMatches = $derived(
		baseAmounts === null ||
			(isConstruction
				? baseAmounts.scope === 'NOTICE' &&
					baseAmounts.requestedBidClsfcNo === null &&
					baseAmounts.items.every((item) => item.bidClsfcNo === null)
				: baseAmounts.scope === 'CLASSIFICATION' &&
					baseAmounts.requestedBidClsfcNo === expectedBidClsfcNo &&
					(expectedBidClsfcNo === null ||
						baseAmounts.items.every((item) => item.bidClsfcNo === expectedBidClsfcNo)))
	);
	/** 선택 분류 응답은 요청 identity와 같은 금액만 채택해 다른 분류의 첫 행을 대신 표시하지 않는다. */
	const baseAmountItem = $derived(
		!baseAmountIdentityMatches
			? null
			: baseAmounts?.scope === 'CLASSIFICATION' && baseAmounts.requestedBidClsfcNo
				? (baseAmounts.items.find((item) => item.bidClsfcNo === baseAmounts.requestedBidClsfcNo) ??
					null)
				: (baseAmounts?.items[0] ?? null)
	);
	/** 전체 분류 화면은 금액을 임의 선택하지 않고, 선택·NOTICE 화면만 Backend의 실제 한 행을 표시한다. */
	const baseAmountDisplay = $derived.by(() => {
		if (baseAmountsError) return '기초금액 조회 실패';
		if (!baseAmounts) return '기초금액 응답 없음';
		if (!baseAmountIdentityMatches) return '분류 identity 불일치 · 상태 계약 누락';
		if (baseAmounts.scope === 'CLASSIFICATION' && baseAmounts.requestedBidClsfcNo === null) {
			return '분류별 금액 · 분류 선택 후 확인';
		}
		if (!baseAmountItem) return '상태 계약 누락';
		return collectedValueLabel(
			baseAmounts.sectionCollectionState,
			availableValueLabel(
				baseAmountItem.availability,
				baseAmountItem.baseAmount,
				(provided) => `${formatNumber(provided)}원`
			)
		);
	});
	const aValueDisplay = $derived(
		collectedValueLabel(
			amount.aValueCollectionState,
			aValueStatusLabel(amount.aValueAcquisitionStatus)
		)
	);
	const lowerBoundRate = $derived(
		lowerBoundRateValueLabel(amount.lowerBoundRate, amount.lowerBoundRateStatus)
	);
</script>

<section aria-labelledby="amount-section-title">
	<h2 id="amount-section-title">입찰 금액</h2>
	<dl>
		<div>
			<dt>{budgetAmountLabel}</dt>
			<dd>{money(amount.budgetAmount)}</dd>
		</div>
		<div>
			<dt>추정가격</dt>
			<dd>{money(amount.estimatedPrice)}</dd>
		</div>
		<div>
			<dt>부가가치세</dt>
			<dd>{money(amount.vatAmount)}</dd>
		</div>
		<div>
			<dt>사업금액</dt>
			<dd class="value-status">
				<span>{availableMoney(amount.projectAmount, amount.projectAmountAvailability)}</span>
				<StatusBadge
					label={valueAvailabilityLabel(amount.projectAmountAvailability)}
					tone={valueAvailabilityTone(amount.projectAmountAvailability)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>예정가격 결정방법</dt>
			<dd>{sourceValueLabel(amount.priceDecisionMethod)}</dd>
		</div>
		<div>
			<dt>기초금액</dt>
			<dd class="collected-value">
				<div class="value-status">
					<span>{baseAmountDisplay}</span>
					{#if baseAmounts}
						<StatusBadge
							label={sectionCollectionStateLabel(baseAmounts.sectionCollectionState)}
							tone={sectionCollectionStatusTone(baseAmounts.sectionCollectionState.status)}
							compact
						/>
					{:else if baseAmountsError}
						<button type="button" class="inline-retry" onclick={onbaseretry}>다시 시도</button>
					{/if}
				</div>
				{#if baseAmounts?.sectionCollectionState.freshness === 'STALE'}
					<span class="last-successful">
						마지막 정상 수집 {lastSuccessfulCollectionLabel(
							baseAmounts.sectionCollectionState,
							formatDateTime
						)}
					</span>
				{/if}
			</dd>
		</div>
		{#if isConstruction}
			<div>
				<dt>A값 상태</dt>
				<dd class="collected-value">
					<div class="value-status">
						<span>{aValueDisplay}</span>
						<StatusBadge
							label={sectionCollectionStateLabel(amount.aValueCollectionState)}
							tone={sectionCollectionStatusTone(amount.aValueCollectionState.status)}
							compact
						/>
					</div>
					{#if amount.aValueCollectionState.freshness === 'STALE'}
						<span class="last-successful">
							마지막 정상 수집 {lastSuccessfulCollectionLabel(
								amount.aValueCollectionState,
								formatDateTime
							)}
						</span>
					{/if}
				</dd>
			</div>
		{/if}
		<div>
			<dt>순공사비</dt>
			<dd class="value-status">
				<span
					>{availableMoney(
						amount.pureConstructionCost,
						amount.pureConstructionCostAvailability
					)}</span
				>
				<StatusBadge
					label={valueAvailabilityLabel(amount.pureConstructionCostAvailability)}
					tone={valueAvailabilityTone(amount.pureConstructionCostAvailability)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>낙찰하한율</dt>
			<dd>{lowerBoundRate}</dd>
		</div>
	</dl>
</section>

<style>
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
	.value-status {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}
	.collected-value {
		display: grid;
		gap: 6px;
	}
	.last-successful {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.inline-retry {
		min-height: 30px;
		padding: 0 9px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	@media (max-width: 760px) {
		dl div {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
