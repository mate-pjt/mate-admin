<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidNoticeResult, BidResultParticipantPage } from '../domain/bid-notice-result';
	import {
		bidNoticeResultStatusLabel,
		bidNoticeResultStatusTone,
		sourceValueLabel
	} from '../domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import BidNoticeResultParticipants from './BidNoticeResultParticipants.svelte';

	let {
		result,
		participants,
		participantsError,
		participantsLoading = false,
		onparticipantsretry,
		onpagechange
	}: {
		result: BidNoticeResult;
		participants: BidResultParticipantPage | null;
		participantsError: LoadError | null;
		participantsLoading?: boolean;
		onparticipantsretry: () => void;
		onpagechange?: (page: number) => void;
	} = $props();

	const money = (value: number | null) =>
		sourceValueLabel(value, (provided) => `${formatNumber(provided)}원`);
	const resultDateTime = (value: string | null) => sourceValueLabel(value, formatDateTime);

	/** Backend가 확정한 회차 상태와 낙찰자 사실을 조합해 화면의 낙찰자 값을 결정한다. */
	function winnerLabel(): string {
		switch (result.resultStatus) {
			case 'AWARDED':
				return sourceValueLabel(result.winner?.companyName);
			case 'NOT_PUBLISHED':
				return bidNoticeResultStatusLabel(result.resultStatus);
			case 'OPENED':
			case 'AWARD_PENDING':
				return '낙찰자 결정 전';
			case 'UNSUCCESSFUL':
				return '유찰';
			case 'REBID':
				return '재입찰';
		}
	}

	/** 낙찰 확정 회차에만 실제 낙찰금액을 표시하고 나머지는 Backend 회차 상태를 그대로 알린다. */
	function winningAmountLabel(): string {
		return result.resultStatus === 'AWARDED'
			? money(result.winner?.successfulBidAmount ?? null)
			: bidNoticeResultStatusLabel(result.resultStatus);
	}
</script>

<div class="result-head">
	<div>
		<strong>{result.rbidNo}회차 결과</strong>
		<small>실제 개찰 {resultDateTime(result.actualOpenAt)}</small>
	</div>
	<StatusBadge
		label={bidNoticeResultStatusLabel(result.resultStatus)}
		tone={bidNoticeResultStatusTone(result.resultStatus)}
		compact
	/>
</div>
<div class="result-summary">
	<span
		>참여 <strong>{sourceValueLabel(result.participantCount, (value) => `${value}개사`)}</strong
		></span
	>
	<span>낙찰자 <strong>{winnerLabel()}</strong></span>
	<span>낙찰금액 <strong>{winningAmountLabel()}</strong></span>
</div>
{#if result.rebid}
	<p class="rebid-schedule">
		재입찰 마감 {formatDateTime(result.rebid.bidDeadlineAt)} · 개찰 {formatDateTime(
			result.rebid.openAt
		)}
	</p>
{/if}
<h3>투찰 내역</h3>
<BidNoticeResultParticipants
	page={participants}
	loadError={participantsError}
	loading={participantsLoading}
	onretry={onparticipantsretry}
	{onpagechange}
/>

<style>
	.result-head,
	.result-summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.result-head small {
		display: block;
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.result-summary {
		justify-content: flex-start;
		flex-wrap: wrap;
		margin-top: 12px;
		padding: 11px;
		background: var(--grayscale-50);
		font-size: var(--font-size-caption);
	}
	h3 {
		margin: 18px 0 0;
		font-size: var(--font-size-body);
	}
	.rebid-schedule {
		margin: 8px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
</style>
