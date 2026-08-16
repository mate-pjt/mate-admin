<script lang="ts">
	import type { BidNoticeProcedure } from '../domain/bid-notice';
	import {
		contractMethodLabel,
		optionalBooleanFactLabel,
		optionalBooleanFactTone,
		sourceValueLabel
	} from '../domain/bid-notice-labels';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		procedure,
		referenceNumber
	}: { procedure: BidNoticeProcedure; referenceNumber: string | null } = $props();
</script>

<section aria-labelledby="procedure-section-title">
	<h2 id="procedure-section-title">입찰 절차</h2>
	<dl>
		<div>
			<dt>공고 참조번호</dt>
			<dd>{sourceValueLabel(referenceNumber)}</dd>
		</div>
		<div>
			<dt>입찰 방식</dt>
			<dd>{sourceValueLabel(procedure.bidMethod)}</dd>
		</div>
		<div>
			<dt>계약 방식</dt>
			<dd>
				{sourceValueLabel(procedure.contractMethod, contractMethodLabel)}
			</dd>
		</div>
		<div>
			<dt>낙찰자 결정방법</dt>
			<dd>{sourceValueLabel(procedure.successfulBidMethod)}</dd>
		</div>
		<div>
			<dt>낙찰방법 적용기준</dt>
			<dd>{sourceValueLabel(procedure.successfulBidMethodStandard)}</dd>
		</div>
		<div>
			<dt>국제입찰</dt>
			<dd>
				<StatusBadge
					label={optionalBooleanFactLabel(procedure.internationalBid, '국제입찰', '국내입찰')}
					tone={optionalBooleanFactTone(procedure.internationalBid)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>재입찰</dt>
			<dd>
				<StatusBadge
					label={optionalBooleanFactLabel(procedure.rebidAllowed, '재입찰 허용', '재입찰 불허')}
					tone={optionalBooleanFactTone(procedure.rebidAllowed)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>입찰보증금 채권자</dt>
			<dd>{sourceValueLabel(procedure.bidSecurityCreditorName)}</dd>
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
	@media (max-width: 760px) {
		dl div {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
