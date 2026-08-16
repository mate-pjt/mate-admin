<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import { requestBidNoticePurchaseItemCollection } from '$lib/features/bid-notices/api/bid-notice-purchase-item-api';
	import type {
		BidNoticePurchaseItemSection,
		PurchaseItemCollectionRequestAccepted
	} from '$lib/features/bid-notices/domain/bid-notice-purchase-item';
	import {
		availableValueLabel,
		lastSuccessfulCollectionLabel,
		sectionCollectionReasonLabel,
		sectionCollectionStateLabel,
		sectionCollectionStatusTone,
		sectionFreshnessLabel,
		sourceValueLabel,
		valueAvailabilityLabel
	} from '$lib/features/bid-notices/domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		section,
		loadError,
		loading = false,
		noticeId,
		contextKey,
		canRecollect = false,
		onretry,
		onaccepted
	}: {
		section: BidNoticePurchaseItemSection | null;
		loadError: LoadError | null;
		loading?: boolean;
		noticeId: string;
		contextKey: string;
		canRecollect?: boolean;
		onretry: () => void;
		onaccepted?: () => void | Promise<void>;
	} = $props();

	let pendingContextKey = $state<string | null>(null);
	let idempotencyKey = $state<string | null>(null);
	let idempotencyContextKey = $state<string | null>(null);
	let accepted = $state<{
		contextKey: string;
		result: PurchaseItemCollectionRequestAccepted;
	} | null>(null);
	let requestError = $state<{ contextKey: string; message: string } | null>(null);
	let confirmationContextKey = $state<string | null>(null);
	const requestPending = $derived(pendingContextKey === contextKey);
	const confirmationOpen = $derived(confirmationContextKey === contextKey);
	const displayedAccepted = $derived(
		accepted && accepted.contextKey === contextKey ? accepted.result : null
	);
	const displayedRequestError = $derived(
		requestError && requestError.contextKey === contextKey ? requestError.message : null
	);

	const availableMoney = (
		amount: number | null,
		availability: BidNoticePurchaseItemSection['summary']['totalAmountAvailability']
	) => availableValueLabel(availability, amount, (provided) => `${formatNumber(provided)}원`);
	function unitPriceRange(summary: BidNoticePurchaseItemSection['summary']): string {
		if (summary.unitPriceRangeAvailability !== 'PROVIDED') {
			return valueAvailabilityLabel(summary.unitPriceRangeAvailability);
		}
		if (summary.minUnitPrice == null || summary.maxUnitPrice == null) {
			throw new Error('PROVIDED unit price range requires minimum and maximum values');
		}
		return `${formatNumber(summary.minUnitPrice)}원 ~ ${formatNumber(summary.maxUnitPrice)}원`;
	}
	const quantity = (amount: number | null, unit: string | null) =>
		amount == null
			? sourceValueLabel(amount)
			: `${formatNumber(amount)} · 단위 ${sourceValueLabel(unit)}`;
	const deliveryPeriod = (deadline: string | null, days: number | null) => {
		const values = [
			deadline == null ? null : `기한 ${deadline}`,
			days == null ? null : `기간 ${formatNumber(days)}일`
		].filter((value): value is string => value !== null);
		return values.length ? values.join(' · ') : sourceValueLabel(deadline);
	};

	function requestConfirmation() {
		if (!canRecollect || loading || requestPending || displayedAccepted) return;
		confirmationContextKey = contextKey;
	}

	async function confirmRecollection() {
		const requestedContextKey = confirmationContextKey;
		if (requestedContextKey !== contextKey) return;
		await requestRecollection();
		if (confirmationContextKey === requestedContextKey) confirmationContextKey = null;
	}

	async function requestRecollection() {
		const requestedContextKey = contextKey;
		if (
			!canRecollect ||
			loading ||
			pendingContextKey === requestedContextKey ||
			accepted?.contextKey === requestedContextKey
		)
			return;

		let requestKey = idempotencyContextKey === requestedContextKey ? idempotencyKey : null;
		if (!requestKey) {
			requestKey = crypto.randomUUID();
			idempotencyKey = requestKey;
			idempotencyContextKey = requestedContextKey;
		}

		pendingContextKey = requestedContextKey;
		requestError = null;
		try {
			const result = await requestBidNoticePurchaseItemCollection(fetch, noticeId, requestKey);
			if (contextKey !== requestedContextKey) return;
			accepted = { contextKey: requestedContextKey, result };
			await onaccepted?.();
		} catch (error) {
			if (contextKey !== requestedContextKey) return;
			requestError = {
				contextKey: requestedContextKey,
				message: error instanceof Error ? error.message : '구매품목 재수집을 요청하지 못했습니다.'
			};
		} finally {
			if (pendingContextKey === requestedContextKey) pendingContextKey = null;
		}
	}
</script>

<section class="purchase-items" aria-labelledby="purchase-item-title" aria-busy={loading}>
	<div class="section-heading">
		<div>
			<h2 id="purchase-item-title">구매품목</h2>
			<p>나라장터에서 수집한 물품 공고의 최신 활성 품목입니다.</p>
		</div>
		<div class="section-actions">
			{#if section}
				<StatusBadge
					label={sectionCollectionStateLabel(section.sectionCollectionState)}
					tone={sectionCollectionStatusTone(section.sectionCollectionState.status)}
				/>
			{/if}
			{#if canRecollect}
				<button
					class="recollect-button"
					type="button"
					onclick={requestConfirmation}
					disabled={loading || requestPending || Boolean(displayedAccepted)}
				>
					{displayedAccepted ? '재수집 접수됨' : requestPending ? '요청 중…' : '구매품목 재수집'}
				</button>
			{/if}
		</div>
	</div>

	{#if displayedAccepted}
		<div class="accepted-notice" role="status">
			<div>
				<StatusBadge label="재수집 접수됨" tone="info" compact />
				<strong
					>{displayedAccepted.duplicate
						? '이미 접수된 재수집 요청을 확인했습니다.'
						: '구매품목 재수집 요청을 접수했습니다.'}</strong
				>
				<p>비동기 처리가 시작될 예정이며, 아직 재수집이 완료된 상태는 아닙니다.</p>
			</div>
			<dl>
				<div>
					<dt>요청 ID</dt>
					<dd>{displayedAccepted.requestId}</dd>
				</div>
				<div>
					<dt>수집 실행 ID</dt>
					<dd>{displayedAccepted.collectionRunId}</dd>
				</div>
				<div>
					<dt>수집 대상 ID</dt>
					<dd>{displayedAccepted.collectionTargetId}</dd>
				</div>
			</dl>
		</div>
	{/if}
	{#if displayedRequestError}
		<div class="request-error" role="alert">
			<strong>재수집 요청을 접수하지 못했습니다.</strong>
			<span>{displayedRequestError}</span>
		</div>
	{/if}

	{#if loading}
		<div class="section-state" role="status">
			<strong>구매품목을 불러오는 중입니다.</strong>
			<p>최신 수집 상태와 품목 목록을 확인하고 있습니다.</p>
		</div>
	{:else if loadError}
		<div class="section-state error" role="alert">
			<strong>{loadError.title}</strong>
			<p>{loadError.description}</p>
			<button type="button" onclick={onretry}>다시 시도</button>
		</div>
	{:else if section}
		{#if section.sectionCollectionState.status === 'FAILED' || section.sectionCollectionState.status === 'PARTIALLY_FAILED'}
			<div class="failure-notice" role="status">
				<strong>{sectionCollectionStateLabel(section.sectionCollectionState)}</strong>
				<span
					>{sectionCollectionReasonLabel(section.sectionCollectionState.reasonCode)} · {sectionFreshnessLabel(
						section.sectionCollectionState.freshness
					)}</span
				>
			</div>
		{/if}

		<div class="summary-grid" aria-label="구매품목 요약">
			<div><span>활성 품목</span><strong>{formatNumber(section.summary.itemCount)}개</strong></div>
			<div>
				<span>총수량</span><strong
					>{availableValueLabel(
						section.summary.totalQuantityAvailability,
						section.summary.totalQuantity,
						formatNumber
					)}</strong
				>
			</div>
			<div>
				<span>총금액</span><strong
					>{availableMoney(
						section.summary.totalAmount,
						section.summary.totalAmountAvailability
					)}</strong
				>
			</div>
			<div>
				<span>단가 범위</span>
				<strong>{unitPriceRange(section.summary)}</strong>
			</div>
			<div>
				<span>마지막 정상 수집</span>
				<strong
					>{lastSuccessfulCollectionLabel(section.sectionCollectionState, formatDateTime)}</strong
				>
			</div>
		</div>

		{#if section.items.length}
			<div class="table-region">
				<table>
					<thead>
						<tr>
							<th>품목</th>
							<th>규격</th>
							<th>수량</th>
							<th>단가</th>
							<th>납품기한</th>
							<th>납품장소·조건</th>
						</tr>
					</thead>
					<tbody>
						{#each section.items as item (item.key)}
							<tr>
								<td class="item-name">
									<strong>{sourceValueLabel(item.detailedItemName)}</strong>
									<small
										>{sourceValueLabel(item.itemClassificationName)} · 분류번호 {sourceValueLabel(
											item.itemClassificationNo
										)} · 세부번호 {sourceValueLabel(item.detailedItemNo)} · 순번
										{item.productSequenceNo}</small
									>
								</td>
								<td>{sourceValueLabel(item.specification)}</td>
								<td class="number">{quantity(item.quantity, item.unit)}</td>
								<td class="number">{availableMoney(item.unitPrice, item.unitPriceAvailability)}</td>
								<td>{deliveryPeriod(item.deliveryDeadline, item.deliveryDays)}</td>
								<td>
									<strong class="delivery-place">{sourceValueLabel(item.deliveryPlace)}</strong>
									<small>{sourceValueLabel(item.deliveryCondition)}</small>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<div class="section-state empty">
				<strong
					>{section.totalElements > 0
						? '이 페이지에 표시할 구매품목이 없습니다.'
						: section.sectionCollectionState.status === 'SUCCEEDED'
							? '구매품목이 없습니다.'
							: sectionCollectionStateLabel(section.sectionCollectionState)}</strong
				>
				<p>
					{section.totalElements > 0
						? '페이지 번호를 이동해 품목 목록을 확인하세요.'
						: section.sectionCollectionState.status === 'SUCCEEDED'
							? '정상 수집 결과 품목이 확인되지 않았습니다.'
							: `${sectionCollectionReasonLabel(section.sectionCollectionState.reasonCode)} · ${sectionFreshnessLabel(section.sectionCollectionState.freshness)}`}
				</p>
			</div>
		{/if}
		{#if section.totalElements > 0}
			<Pagination
				page={section.page}
				totalPages={section.totalPages}
				totalElements={section.totalElements}
				pageSize={section.size}
				queryParam="purchaseItemPage"
			/>
		{/if}

		<div class="section-meta">
			{#if section.sectionCollectionState.sourceVersionAt}
				<span
					>공고 데이터 버전 {formatDateTime(section.sectionCollectionState.sourceVersionAt)}</span
				>
			{/if}
			<span>공고 ID {section.bidNoticeId}</span>
		</div>
	{/if}
</section>

<ConfirmDialog
	open={confirmationOpen}
	title="구매품목 재수집 요청"
	description={`공고 ID ${noticeId}의 구매품목을 다시 수집하도록 Backend에 요청합니다. 계속하시겠습니까?`}
	confirmLabel="재수집 요청"
	confirming={requestPending}
	onconfirm={confirmRecollection}
	oncancel={() => (confirmationContextKey = null)}
/>

<style>
	.purchase-items {
		margin-top: 16px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.section-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 14px;
	}
	.section-actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-wrap: wrap;
		gap: 8px;
	}
	.recollect-button {
		min-height: 32px;
		padding: 0 11px;
		border: 1px solid var(--primary);
		border-radius: 6px;
		background: var(--primary);
		color: var(--basic-white);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.recollect-button:disabled {
		border-color: var(--grayscale-300);
		background: var(--grayscale-200);
		color: var(--grayscale-600);
		cursor: default;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.section-heading p,
	.section-state p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.failure-notice {
		display: flex;
		align-items: center;
		gap: 8px 16px;
		margin-bottom: 12px;
		padding: 10px 12px;
		border: 1px solid #ffd5d5;
		border-radius: 6px;
		background: #fff7f7;
		color: var(--danger);
		font-size: var(--font-size-caption);
	}
	.accepted-notice {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 20px;
		margin-bottom: 12px;
		padding: 12px;
		border: 1px solid var(--primary-300);
		border-radius: 6px;
		background: var(--primary-100);
	}
	.accepted-notice > div {
		display: grid;
		justify-items: start;
		gap: 7px;
	}
	.accepted-notice strong {
		font-size: var(--font-size-body-sm);
	}
	.accepted-notice p {
		margin: 0;
		color: var(--primary-800);
		font-size: var(--font-size-caption);
	}
	.accepted-notice dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(90px, 1fr));
		gap: 12px;
		margin: 0;
	}
	.accepted-notice dl div {
		display: grid;
		gap: 3px;
	}
	.accepted-notice dt {
		color: var(--primary-700);
		font-size: var(--font-size-caption);
	}
	.accepted-notice dd {
		margin: 0;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
	}
	.request-error {
		display: flex;
		align-items: center;
		gap: 8px 14px;
		margin-bottom: 12px;
		padding: 10px 12px;
		border: 1px solid #ffd5d5;
		border-radius: 6px;
		background: #fff7f7;
		color: var(--danger);
		font-size: var(--font-size-caption);
	}
	.summary-grid {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 14px;
	}
	.summary-grid div {
		display: grid;
		gap: 4px;
		min-width: 0;
		padding: 10px 11px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
		background: var(--grayscale-50);
	}
	.summary-grid span,
	.section-meta {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.summary-grid strong {
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		overflow-wrap: anywhere;
	}
	.table-region {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-bottom: 0;
		border-radius: 6px 6px 0 0;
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
	.number {
		white-space: nowrap;
	}
	.section-state {
		display: grid;
		min-height: 220px;
		place-content: center;
		justify-items: center;
		padding: 32px;
		border: 1px dashed var(--grayscale-300);
		border-radius: 6px;
		text-align: center;
	}
	.section-state.error strong {
		color: var(--danger);
	}
	.section-state button {
		min-height: 36px;
		margin-top: 14px;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.section-meta {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		margin-top: 12px;
	}
	:global(.purchase-items .pagination) {
		border: 1px solid var(--border);
		border-radius: 0 0 6px 6px;
	}
	@media (max-width: 940px) {
		.summary-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 620px) {
		.section-heading,
		.failure-notice,
		.accepted-notice,
		.request-error,
		.section-meta {
			align-items: flex-start;
			flex-direction: column;
		}
		.section-actions {
			justify-content: flex-start;
		}
		.accepted-notice dl {
			grid-template-columns: 1fr;
		}
		.summary-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
