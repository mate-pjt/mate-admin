<script lang="ts">
	import type { BidNoticeJointSupply } from '../domain/bid-notice';
	import {
		agreementDeadlineLabel,
		jointSupplyAgreementReceiptLabel,
		jointSupplyAgreementReceiptTone,
		metadataAvailabilityTone,
		regionalMandatoryJointContractLabel,
		regionalMandatoryJointContractTone,
		sourceValueLabel
	} from '../domain/bid-notice-labels';
	import { formatDateTime } from '$lib/ui/format';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let { jointSupply }: { jointSupply: BidNoticeJointSupply } = $props();
	const deadlineLabel = $derived(
		agreementDeadlineLabel(
			jointSupply.agreementDeadlineAvailability,
			formatDateTime(jointSupply.agreementDeadlineAt)
		)
	);
</script>

<section aria-labelledby="joint-supply-section-title">
	<h2 id="joint-supply-section-title">공동수급</h2>
	<dl>
		<div>
			<dt>공동수급 방식코드</dt>
			<dd>{sourceValueLabel(jointSupply.methodCode)}</dd>
		</div>
		<div>
			<dt>공동수급 방식</dt>
			<dd>{sourceValueLabel(jointSupply.methodName)}</dd>
		</div>
		<div>
			<dt>협정서 접수유형</dt>
			<dd class="receipt-value">
				<StatusBadge
					label={jointSupplyAgreementReceiptLabel(jointSupply)}
					tone={jointSupplyAgreementReceiptTone(jointSupply.agreementReceiptType)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>협정서 접수마감</dt>
			<dd>
				<StatusBadge
					label={deadlineLabel}
					tone={metadataAvailabilityTone(jointSupply.agreementDeadlineAvailability)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>지역의무공동도급</dt>
			<dd>
				<StatusBadge
					label={regionalMandatoryJointContractLabel(jointSupply.regionalMandatoryStatus)}
					tone={regionalMandatoryJointContractTone(jointSupply.regionalMandatoryStatus)}
					compact
				/>
			</dd>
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
	.receipt-value :global(.status-badge) {
		max-width: 100%;
		line-height: var(--line-height-140);
		white-space: normal;
	}
	@media (max-width: 760px) {
		dl div {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
