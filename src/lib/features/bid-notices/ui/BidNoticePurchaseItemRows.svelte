<script lang="ts">
	import type { BidNoticePurchaseItem } from '../domain/bid-notice-purchase-item';
	import { availableValueLabel, sourceValueLabel } from '../domain/bid-notice-labels';
	import { purchaseItemSpecificationPresentation } from '../domain/bid-notice-purchase-item-labels';
	import { formatNumber } from '$lib/ui/format';

	let { items }: { items: BidNoticePurchaseItem[] } = $props();
	const availableMoney = (
		amount: number | null,
		availability: BidNoticePurchaseItem['unitPriceAvailability']
	) => availableValueLabel(availability, amount, (provided) => `${formatNumber(provided)}원`);
	const quantity = (amount: number | null, unit: string | null) =>
		amount == null
			? sourceValueLabel(amount)
			: `${formatNumber(amount)} · 단위 ${sourceValueLabel(unit)}`;
	/** 납품 기한과 기간 중 Backend가 실제 제공한 값만 조합하고 둘 다 없으면 미제공으로 표시한다. */
	const deliveryPeriod = (deadline: string | null, days: number | null) => {
		const values = [
			deadline == null ? null : `기한 ${deadline}`,
			days == null ? null : `기간 ${formatNumber(days)}일`
		].filter((value): value is string => value !== null);
		return values.length ? values.join(' · ') : sourceValueLabel(deadline);
	};
</script>

{#if items.length}
	<div class="table-region" role="region" aria-label="구매품목 상세">
		<table>
			<caption class="visually-hidden">분류별 구매품목 상세</caption>
			<thead>
				<tr>
					<th scope="col">품목</th>
					<th scope="col">규격</th>
					<th scope="col">수량</th>
					<th scope="col">단가</th>
					<th scope="col">납품기한</th>
					<th scope="col">납품장소·조건</th>
				</tr>
			</thead>
			<tbody>
				{#each items as item (item.key)}
					{@const specification = purchaseItemSpecificationPresentation(item)}
					<tr>
						<td class="item-name" data-label="품목">
							<strong>{sourceValueLabel(item.detailedItemName)}</strong>
							<small
								>{sourceValueLabel(item.itemClassificationName)} · 분류번호 {sourceValueLabel(
									item.itemClassificationNo
								)} · 세부번호 {sourceValueLabel(item.detailedItemNo)} · 순번 {item.productSequenceNo}</small
							>
						</td>
						<td data-label="규격">
							<span class="specification-type">{specification.type}</span>
							<small>{specification.value}</small>
						</td>
						<td class="number" data-label="수량">{quantity(item.quantity, item.unit)}</td>
						<td class="number" data-label="단가"
							>{availableMoney(item.unitPrice, item.unitPriceAvailability)}</td
						>
						<td data-label="납품기한">{deliveryPeriod(item.deliveryDeadline, item.deliveryDays)}</td
						>
						<td data-label="납품장소·조건">
							<strong class="delivery-place">{sourceValueLabel(item.deliveryPlace)}</strong>
							<small>{sourceValueLabel(item.deliveryCondition)}</small>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<style>
	.table-region {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	table {
		width: 100%;
		min-width: 1040px;
		border-collapse: collapse;
		font-size: var(--font-size-caption);
	}
	th,
	td {
		padding: 10px 12px;
		border-bottom: 1px solid var(--grayscale-200);
		text-align: left;
		vertical-align: top;
	}
	th {
		background: var(--grayscale-50);
		color: var(--muted);
		font-weight: var(--font-weight-semibold);
		white-space: nowrap;
	}
	tbody tr:last-child td {
		border-bottom: 0;
	}
	.item-name {
		min-width: 250px;
	}
	.item-name strong,
	.delivery-place {
		display: block;
		font-weight: var(--font-weight-semibold);
	}
	td small {
		display: block;
		margin-top: 4px;
		color: var(--muted);
		line-height: var(--line-height-140);
	}
	.specification-type {
		display: inline-flex;
		padding: 2px 7px;
		border-radius: 999px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-weight: var(--font-weight-semibold);
	}
	.number {
		white-space: nowrap;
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
			grid-template-columns: 92px minmax(0, 1fr);
			gap: 8px;
			padding: 7px 0;
			border-bottom: 1px solid var(--grayscale-100);
		}
		td:last-child {
			border-bottom: 0;
		}
		td::before {
			color: var(--muted);
			content: attr(data-label);
			font-weight: var(--font-weight-semibold);
		}
		.item-name {
			min-width: 0;
		}
		.number {
			white-space: normal;
		}
	}
</style>
