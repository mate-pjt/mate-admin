<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type {
		BidNoticeAuditEvent,
		BidNoticeManagementSummary as ManagementSummary,
		BidNoticeQualityIssues as QualityIssues,
		BidNoticeSourceTrace,
		PageResult
	} from '../domain/admin-bid-notice';
	import BidNoticeAuditEvents from './BidNoticeAuditEvents.svelte';
	import BidNoticeManagementSummary from './BidNoticeManagementSummary.svelte';
	import BidNoticeQualityIssues from './BidNoticeQualityIssues.svelte';
	import BidNoticeSourceTraces from './BidNoticeSourceTraces.svelte';

	let {
		noticeId,
		management,
		managementError,
		quality,
		qualityError,
		sourceTraces,
		sourceTracesError,
		auditEvents,
		auditEventsError,
		canOperate,
		onretry,
		onaccepted
	}: {
		noticeId: string;
		management: ManagementSummary | null;
		managementError: LoadError | null;
		quality: QualityIssues | null;
		qualityError: LoadError | null;
		sourceTraces: PageResult<BidNoticeSourceTrace> | null;
		sourceTracesError: LoadError | null;
		auditEvents: PageResult<BidNoticeAuditEvent> | null;
		auditEventsError: LoadError | null;
		canOperate: boolean;
		onretry: () => void;
		onaccepted: () => void | Promise<void>;
	} = $props();
</script>

<div class="operations">
	<BidNoticeManagementSummary
		{noticeId}
		summary={management}
		loadError={managementError}
		{canOperate}
		{onretry}
		{onaccepted}
	/>
	<div class="pair">
		<BidNoticeQualityIssues {quality} loadError={qualityError} {onretry} /><BidNoticeAuditEvents
			events={auditEvents}
			loadError={auditEventsError}
			{onretry}
		/>
	</div>
	<BidNoticeSourceTraces traces={sourceTraces} loadError={sourceTracesError} {onretry} />
</div>

<style>
	.operations {
		display: grid;
		gap: 12px;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
		gap: 12px;
	}
	@media (max-width: 900px) {
		.pair {
			grid-template-columns: 1fr;
		}
	}
</style>
