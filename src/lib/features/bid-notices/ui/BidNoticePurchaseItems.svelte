<script lang="ts">
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { toLoadError, type LoadError } from '$lib/api/load-error';
	import { getBidNoticeBaseAmounts } from '$lib/features/bid-notices/api/bid-notice-base-amount-api';
	import {
		getBidNoticePurchaseItems,
		requestBidNoticePurchaseItemCollection
	} from '$lib/features/bid-notices/api/bid-notice-purchase-item-api';
	import type { BidNoticeBaseAmountSection } from '$lib/features/bid-notices/domain/bid-notice-base-amount';
	import type { BidNoticeClassificationContext } from '$lib/features/bid-notices/domain/bid-notice';
	import { groupPurchaseItemsByClassification } from '$lib/features/bid-notices/domain/bid-notice-classification';
	import { assertKnownClassificationRows } from '$lib/features/bid-notices/domain/bid-notice-classification-contract';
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
		valueAvailabilityLabel,
		valueAvailabilityTone
	} from '$lib/features/bid-notices/domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import BidNoticePurchaseItemRows from './BidNoticePurchaseItemRows.svelte';

	let {
		section: loadedSection,
		loadError: loadedLoadError,
		baseAmounts: loadedBaseAmounts,
		baseAmountsError: loadedBaseAmountsError,
		classificationContext,
		loading = false,
		noticeId,
		contextKey,
		canRecollect = false,
		onaccepted
	}: {
		section: BidNoticePurchaseItemSection | null;
		loadError: LoadError | null;
		baseAmounts: BidNoticeBaseAmountSection | null;
		baseAmountsError: LoadError | null;
		classificationContext: BidNoticeClassificationContext;
		loading?: boolean;
		noticeId: string;
		contextKey: string;
		canRecollect?: boolean;
		onaccepted?: () => void | Promise<void>;
	} = $props();
	let section = $state<BidNoticePurchaseItemSection | null>(null);
	let loadError = $state<LoadError | null>(null);
	let baseAmounts = $state<BidNoticeBaseAmountSection | null>(null);
	let baseAmountsError = $state<LoadError | null>(null);
	let purchaseRetrying = $state(false);
	let baseAmountsRetrying = $state(false);
	let purchaseRetryVersion = 0;
	let baseAmountsRetryVersion = 0;

	// route가 새 공고·분류·page의 초기 resource를 전달할 때만 local retry 결과를 새 입력으로 교체한다.
	$effect(() => {
		void contextKey;
		void page.url.searchParams.get('purchaseItemPage');
		section = loadedSection;
		loadError = loadedLoadError;
		baseAmounts = loadedBaseAmounts;
		baseAmountsError = loadedBaseAmountsError;
		purchaseRetrying = false;
		baseAmountsRetrying = false;
		purchaseRetryVersion += 1;
		baseAmountsRetryVersion += 1;
	});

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
	const selectedBidClsfcNo = $derived(classificationContext.selectedBidClsfcNo);
	const groups = $derived(
		!selectedBidClsfcNo
			? groupPurchaseItemsByClassification(classificationContext, section, baseAmounts)
			: []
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

	/** 그룹 선택 시 현재 tab과 목록 복귀 위치는 유지하고 section 내부 pagination만 초기화한다. */
	function groupHref(bidClsfcNo: string): string {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.set('tab', 'purchase-items');
		params.set('bidClsfcNo', bidClsfcNo);
		params.delete('purchaseItemPage');
		params.delete('sourceTracePage');
		params.delete('auditEventPage');
		params.delete('bidResultId');
		params.delete('resultModal');
		params.delete('participantPage');
		return `?${params.toString()}`;
	}

	/** Backend가 준 분류 row만 찾고 누락을 다른 분류나 판정 전으로 대신하지 않는다. */
	function baseAmountItem(bidClsfcNo: string): BidNoticeBaseAmountSection['items'][number] | null {
		return baseAmounts?.items.find((candidate) => candidate.bidClsfcNo === bidClsfcNo) ?? null;
	}

	/** 금액 availability만 값 문구로 바꾸며 수집 실패·stale 상태는 별도 badge와 시각으로 남긴다. */
	function baseAmountValueLabel(bidClsfcNo: string): string {
		if (baseAmountsRetrying) return '기초금액 확인 중';
		if (baseAmountsError) return '기초금액 조회 실패';
		if (!baseAmounts) return '기초금액 응답 없음';
		const item = baseAmountItem(bidClsfcNo);
		return item
			? availableValueLabel(
					item.availability,
					item.baseAmount,
					(value) => `${formatNumber(value)}원`
				)
			: '상태 계약 누락';
	}

	/** 구매품목 실패 retry는 현재 분류·page의 품목 API만 다시 호출하고 성공한 기초금액은 유지한다. */
	async function retryPurchaseItems(): Promise<void> {
		if (purchaseRetrying) return;
		const requestedContextKey = contextKey;
		const requestedPage = page.url.searchParams.get('purchaseItemPage');
		const requestVersion = ++purchaseRetryVersion;
		purchaseRetrying = true;
		loadError = null;
		try {
			const rawPage = page.url.searchParams.get('purchaseItemPage');
			const purchaseItemPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 0;
			const result = await getBidNoticePurchaseItems(
				fetch,
				noticeId,
				Number.isSafeInteger(purchaseItemPage) ? purchaseItemPage : 0,
				50,
				selectedBidClsfcNo
			);
			assertKnownClassificationRows(
				classificationContext.classifications.map(({ bidClsfcNo }) => bidClsfcNo),
				result.items.map(({ bidClsfcNo }) => bidClsfcNo),
				'구매품목'
			);
			if (
				requestVersion !== purchaseRetryVersion ||
				requestedContextKey !== contextKey ||
				requestedPage !== page.url.searchParams.get('purchaseItemPage')
			)
				return;
			section = result;
		} catch (error) {
			if (
				requestVersion !== purchaseRetryVersion ||
				requestedContextKey !== contextKey ||
				requestedPage !== page.url.searchParams.get('purchaseItemPage')
			)
				return;
			loadError = { ...toLoadError(error), title: '구매품목을 불러오지 못했습니다.' };
		} finally {
			if (requestVersion === purchaseRetryVersion) purchaseRetrying = false;
		}
	}

	/** 기초금액 실패 retry는 금액 API만 다시 호출하고 현재 구매품목 page와 재수집 상태는 유지한다. */
	async function retryBaseAmounts(): Promise<void> {
		if (baseAmountsRetrying) return;
		const requestedContextKey = contextKey;
		const requestVersion = ++baseAmountsRetryVersion;
		baseAmountsRetrying = true;
		baseAmountsError = null;
		try {
			const result = await getBidNoticeBaseAmounts(fetch, noticeId, selectedBidClsfcNo);
			assertKnownClassificationRows(
				classificationContext.classifications.map(({ bidClsfcNo }) => bidClsfcNo),
				result.items.map(({ bidClsfcNo }) => bidClsfcNo),
				'기초금액'
			);
			if (requestVersion !== baseAmountsRetryVersion || requestedContextKey !== contextKey) return;
			baseAmounts = result;
		} catch (error) {
			if (requestVersion !== baseAmountsRetryVersion || requestedContextKey !== contextKey) return;
			baseAmountsError = {
				...toLoadError(error),
				title: '분류별 기초금액을 불러오지 못했습니다.'
			};
		} finally {
			if (requestVersion === baseAmountsRetryVersion) baseAmountsRetrying = false;
		}
	}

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

{#snippet baseAmountFact(bidClsfcNo: string)}
	{@const item = baseAmountItem(bidClsfcNo)}
	<div class="base-amount-fact">
		<strong>{baseAmountValueLabel(bidClsfcNo)}</strong>
		<div class="base-amount-states">
			{#if item}
				<StatusBadge
					label={valueAvailabilityLabel(item.availability)}
					tone={valueAvailabilityTone(item.availability)}
					compact
				/>
			{/if}
			{#if baseAmounts}
				<StatusBadge
					label={sectionCollectionStateLabel(baseAmounts.sectionCollectionState)}
					tone={sectionCollectionStatusTone(baseAmounts.sectionCollectionState.status)}
					compact
				/>
			{/if}
		</div>
		{#if baseAmounts?.sectionCollectionState.freshness === 'STALE'}
			<small>
				마지막 정상 수집 {lastSuccessfulCollectionLabel(
					baseAmounts.sectionCollectionState,
					formatDateTime
				)}
			</small>
		{/if}
	</div>
{/snippet}

{#snippet classificationGroups()}
	<div class="classification-groups">
		{#each groups as group (group.bidClsfcNo)}
			<article class="classification-group">
				<header>
					<div>
						<strong>{group.bidClsfcNo}분류</strong>
						<span>기초금액</span>
						{@render baseAmountFact(group.bidClsfcNo)}
					</div>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={groupHref(group.bidClsfcNo)}>해당 분류 공고 보기</a>
				</header>
				{#if group.items.length}
					<BidNoticePurchaseItemRows items={group.items} />
				{:else}
					<p class="group-empty">
						{loadError
							? '구매품목 조회 실패로 현재 품목을 확인할 수 없습니다.'
							: '현재 페이지에 표시된 구매품목이 없습니다.'}
					</p>
				{/if}
			</article>
		{/each}
	</div>
	{#if baseAmountsError}
		<div class="base-amount-error" role="alert">
			<span>{baseAmountsError.title}</span>
			<button type="button" onclick={retryBaseAmounts} disabled={baseAmountsRetrying}
				>{baseAmountsRetrying ? '금액 확인 중…' : '금액 다시 시도'}</button
			>
		</div>
	{/if}
{/snippet}

<section
	class="purchase-items"
	aria-labelledby="purchase-item-title"
	aria-busy={loading || purchaseRetrying || baseAmountsRetrying}
>
	<div class="section-heading">
		<div>
			<h2 id="purchase-item-title">구매품목</h2>
			<p>나라장터에서 수집한 물품·용역 공고의 최신 활성 품목입니다.</p>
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

	{#if loading || (purchaseRetrying && !section)}
		<div class="section-state" role="status">
			<strong>구매품목을 불러오는 중입니다.</strong>
			<p>최신 수집 상태와 품목 목록을 확인하고 있습니다.</p>
		</div>
	{:else if loadError}
		<div class="section-state error" role="alert">
			<strong>{loadError.title}</strong>
			<p>{loadError.description}</p>
			<button type="button" onclick={retryPurchaseItems} disabled={purchaseRetrying}
				>{purchaseRetrying ? '불러오는 중…' : '다시 시도'}</button
			>
		</div>
		{#if selectedBidClsfcNo}
			<div class="selected-base-amount">
				<span>{selectedBidClsfcNo}분류 기초금액</span>
				{@render baseAmountFact(selectedBidClsfcNo)}
				{#if baseAmountsError}<button type="button" onclick={retryBaseAmounts}
						>금액 다시 시도</button
					>{/if}
			</div>
		{:else if groups.length}
			{@render classificationGroups()}
		{/if}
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

		{#if selectedBidClsfcNo}
			<div class="selected-base-amount">
				<span>{selectedBidClsfcNo}분류 기초금액</span>
				{@render baseAmountFact(selectedBidClsfcNo)}
				{#if baseAmountsError}<button type="button" onclick={retryBaseAmounts}
						>금액 다시 시도</button
					>{/if}
			</div>
			{#if section.items.length}
				<BidNoticePurchaseItemRows items={section.items} />
			{:else}
				<div class="section-state empty">
					<strong>선택한 분류에 구매품목이 없습니다.</strong>
					<p>{sectionCollectionStateLabel(section.sectionCollectionState)}</p>
				</div>
			{/if}
		{:else if groups.length}
			{@render classificationGroups()}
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
	.selected-base-amount,
	.classification-group > header,
	.base-amount-error {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.selected-base-amount {
		margin-bottom: 10px;
		padding: 11px 12px;
		border: 1px solid var(--primary-300);
		border-radius: 6px;
		background: var(--primary-100);
		font-size: var(--font-size-body-sm);
	}
	.base-amount-fact {
		display: grid;
		justify-items: end;
		gap: 5px;
	}
	.base-amount-states {
		display: flex;
		justify-content: flex-end;
		flex-wrap: wrap;
		gap: 6px;
	}
	.base-amount-fact small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.classification-groups {
		display: grid;
		gap: 14px;
	}
	.classification-group {
		padding: 12px;
		border: 1px solid var(--grayscale-200);
		border-radius: 8px;
	}
	.classification-group > header {
		margin-bottom: 10px;
	}
	.classification-group > header div {
		display: grid;
		gap: 3px;
	}
	.classification-group > header span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.classification-group > header a,
	.selected-base-amount button,
	.base-amount-error button {
		display: inline-flex;
		min-height: 32px;
		align-items: center;
		padding: 0 10px;
		border: 1px solid var(--primary);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--primary-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.group-empty,
	.base-amount-error {
		margin: 0;
		padding: 14px;
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.base-amount-error {
		margin-top: 10px;
		border: 1px solid #ffd5d5;
		color: var(--danger);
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
		.section-meta,
		.classification-group > header,
		.selected-base-amount,
		.base-amount-error {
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
		.base-amount-fact {
			justify-items: start;
		}
		.base-amount-states {
			justify-content: flex-start;
		}
	}
</style>
