<script lang="ts">
	import type { BidNoticeAmount, BidType } from '../domain/bid-notice';
	import {
		aValueStatusLabel,
		availableValueLabel,
		baseAmountValueLabel,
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

	let { amount, bidType }: { amount: BidNoticeAmount; bidType: BidType } = $props();
	const isConstruction = $derived(bidType === 'CONSTRUCTION');
	const budgetAmountLabel = $derived(isConstruction ? '예산금액' : '배정예산금액');
	const money = (value: number | null) =>
		sourceValueLabel(value, (provided) => `${formatNumber(provided)}원`);
	const availableMoney = (
		value: number | null,
		availability: BidNoticeAmount['projectAmountAvailability']
	) => availableValueLabel(availability, value, (provided) => `${formatNumber(provided)}원`);
	const baseAmountDisplay = $derived(
		collectedValueLabel(
			amount.baseAmountCollectionState,
			baseAmountValueLabel(amount.basePrice, amount.baseAmountPublicationStatus)
		)
	);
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
		{#if isConstruction}
			<div>
				<dt>기초금액</dt>
				<dd class="collected-value">
					<div class="value-status">
						<span>{baseAmountDisplay}</span>
						<StatusBadge
							label={sectionCollectionStateLabel(amount.baseAmountCollectionState)}
							tone={sectionCollectionStatusTone(amount.baseAmountCollectionState.status)}
							compact
						/>
					</div>
					{#if amount.baseAmountCollectionState.freshness === 'STALE'}
						<span class="last-successful">
							마지막 정상 수집 {lastSuccessfulCollectionLabel(
								amount.baseAmountCollectionState,
								formatDateTime
							)}
						</span>
					{/if}
				</dd>
			</div>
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
	@media (max-width: 760px) {
		dl div {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
