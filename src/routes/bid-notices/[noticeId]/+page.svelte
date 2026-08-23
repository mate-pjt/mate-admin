<script lang="ts">
	import { invalidate, invalidateAll } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { toLoadError, type LoadError } from '$lib/api/load-error';
	import { hasPermission } from '$lib/features/auth/domain/admin-session';
	import { getBidNoticeRelatedNotices } from '$lib/features/bid-notices/api/bid-notice-related-api';
	import {
		bidNoticeStatusLabel,
		bidTypeLabel,
		isPurchaseItemCollectionTarget
	} from '$lib/features/bid-notices/domain/bid-notice-labels';
	import { bidNoticeDisplayName } from '$lib/features/bid-notices/domain/bid-notice-classification';
	import type { BidNoticeDetail } from '$lib/features/bid-notices/domain/bid-notice';
	import {
		assertBidNoticeRelatedSourceContract,
		type BidNoticeRelatedSlice
	} from '$lib/features/bid-notices/domain/bid-notice-related';
	import BidNoticeAttachments from '$lib/features/bid-notices/ui/BidNoticeAttachments.svelte';
	import BidNoticeBidResults from '$lib/features/bid-notices/ui/BidNoticeBidResults.svelte';
	import BidNoticeOperations from '$lib/features/bid-notices/ui/BidNoticeOperations.svelte';
	import BidNoticeOverview from '$lib/features/bid-notices/ui/BidNoticeOverview.svelte';
	import BidNoticePurchaseItems from '$lib/features/bid-notices/ui/BidNoticePurchaseItems.svelte';
	import BidNoticeClassificationNavigation from '$lib/features/bid-notices/ui/BidNoticeClassificationNavigation.svelte';
	import {
		isCurrentBidNoticeRelatedRetry,
		type BidNoticeRelatedRetryIdentity
	} from '$lib/features/bid-notices/ui/BidNoticeRelatedNotices.retry';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { BidNoticeDetailTab, BidNoticeRelatedOutcome } from './+page';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tabs = $derived<Array<{ value: BidNoticeDetailTab; label: string }>>([
		{ value: 'overview', label: '공고 정보' },
		...(data.notice && isPurchaseItemCollectionTarget(data.notice.header.bidType)
			? [{ value: 'purchase-items' as const, label: '구매품목' }]
			: []),
		{ value: 'attachments', label: '첨부파일' },
		{ value: 'bid-results', label: '개찰·낙찰' },
		{ value: 'operations', label: '수집·운영' }
	]);
	const pendingTab = $derived(
		navigating.to?.url.pathname === page.url.pathname
			? (navigating.to.url.searchParams.get('tab') as BidNoticeDetailTab | null)
			: null
	);
	const visibleTab = $derived(pendingTab ?? data.tab);
	/** 같은 분류 모달의 회차만 바꿀 때는 기존 dialog를 유지해 focus와 화면 문맥이 끊기지 않게 한다. */
	const staysInSameResultModal = $derived(
		Boolean(
			page.url.searchParams.get('bidResultId') &&
			navigating.to?.url.searchParams.get('bidResultId') &&
			navigating.to.url.pathname === page.url.pathname &&
			navigating.to.url.searchParams.get('tab') === page.url.searchParams.get('tab') &&
			navigating.to.url.searchParams.get('bidClsfcNo') === page.url.searchParams.get('bidClsfcNo')
		)
	);
	/** 같은 route에서 tab·분류·모달 identity가 바뀌는 동안 이전 문맥의 section을 새 화면처럼 보여주지 않는다. */
	const navigationContextChanged = $derived(
		Boolean(
			navigating.to?.url.pathname === page.url.pathname &&
			((['tab', 'bidClsfcNo', 'resultModal'] as const).some(
				(key) => navigating.to?.url.searchParams.get(key) !== page.url.searchParams.get(key)
			) ||
				(navigating.to.url.searchParams.get('bidResultId') !==
					page.url.searchParams.get('bidResultId') &&
					!staysInSameResultModal))
		)
	);
	const tabLoading = $derived(
		Boolean(pendingTab && pendingTab !== data.tab) || navigationContextChanged
	);
	/** 분류를 바꾸면 재수집 confirmation과 접수 결과가 이전 하위 공고에서 이어지지 않게 문맥을 구분한다. */
	const contextKey = $derived(
		`${data.notice?.id ?? ''}:${data.notice?.classificationContext.selectedBidClsfcNo ?? 'ALL'}:${data.management?.revision ?? ''}`
	);
	const relatedContextKey = $derived(
		`${data.notice?.id ?? ''}:${data.notice?.classificationContext.selectedBidClsfcNo ?? 'ALL'}`
	);
	const canOperate = $derived(hasPermission(data.adminSession, 'BID_NOTICE_OPERATE'));
	type RelatedRetryState = BidNoticeRelatedRetryIdentity & {
		loading: boolean;
		outcome: BidNoticeRelatedOutcome | null;
	};
	let relatedRequestVersion = 0;
	let relatedRetryState = $state<RelatedRetryState | null>(null);
	const activeRelatedRetry = $derived(
		relatedRetryState &&
			isCurrentBidNoticeRelatedRetry(relatedRetryState, {
				contextKey: relatedContextKey,
				requestVersion: relatedRequestVersion,
				originalLoadOperation: data.relatedNotices
			})
			? relatedRetryState
			: null
	);

	/** 탭 이동은 실제 분류와 목록 복귀 위치를 유지하고 이전 탭의 modal·pagination만 버린다. */
	function tabHref(tab: BidNoticeDetailTab): string {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.set('tab', tab);
		for (const key of [
			'purchaseItemPage',
			'sourceTracePage',
			'auditEventPage',
			'bidResultId',
			'resultModal',
			'participantPage'
		])
			params.delete(key);
		return `?${params.toString()}`;
	}

	async function refreshCurrentDetail() {
		await invalidate(
			(url) =>
				url.pathname.includes(`/bid-notices/${data.notice?.id ?? ''}`) ||
				url.pathname.includes('/admin/nara/purchase-item-collection-requests') ||
				url.pathname.includes('/admin/nara/base-amount-collection-requests')
		);
	}

	/** section retry가 다른 성공 section을 다시 가리지 않도록 load의 개별 dependency만 무효화한다. */
	async function retrySection(section: 'base-amounts' | 'attachments') {
		await invalidate(`app:bid-notice:${section}`);
	}

	/** 관련공고만 다시 요청하고 늦게 끝난 이전 공고·분류 응답은 현재 화면 state에 반영하지 않는다. */
	async function retryRelatedNotices(): Promise<void> {
		const notice = data.notice;
		const operation = data.relatedNotices;
		if (!notice || !operation) return;
		const retryIdentity: BidNoticeRelatedRetryIdentity = {
			contextKey: relatedContextKey,
			requestVersion: ++relatedRequestVersion,
			originalLoadOperation: operation
		};
		relatedRetryState = {
			...retryIdentity,
			loading: true,
			outcome: null
		};
		let outcome: BidNoticeRelatedOutcome;
		try {
			const section = await getBidNoticeRelatedNotices(
				fetch,
				notice.id,
				notice.classificationContext.selectedBidClsfcNo
			);
			assertBidNoticeRelatedSourceContract(notice.header.bidType, section);
			outcome = { section, error: null };
		} catch (error) {
			outcome = {
				section: null,
				error: {
					...toLoadError(error),
					title: '관련 최근공고를 불러오지 못했습니다.'
				}
			};
		}
		if (
			!isCurrentBidNoticeRelatedRetry(retryIdentity, {
				contextKey: relatedContextKey,
				requestVersion: relatedRequestVersion,
				originalLoadOperation: data.relatedNotices
			})
		) {
			return;
		}
		relatedRetryState = {
			...retryIdentity,
			loading: false,
			outcome
		};
	}
</script>

{#snippet overview(
	notice: BidNoticeDetail,
	relatedNotices: BidNoticeRelatedSlice | null,
	relatedNoticesError: LoadError | null,
	relatedNoticesLoading: boolean
)}
	<BidNoticeOverview
		{notice}
		baseAmounts={data.baseAmounts}
		baseAmountsError={data.baseAmountsError}
		onbaseretry={() => retrySection('base-amounts')}
		{relatedNotices}
		{relatedNoticesError}
		{relatedNoticesLoading}
		listHref={data.listHref}
		onrelatedretry={retryRelatedNotices}
	/>
{/snippet}

{#if data.loadError}
	<PageHeader eyebrow="데이터 조회" title="공고 상세" />
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.notice}
	{@const notice = data.notice}
	<PageHeader
		eyebrow={`${notice.sourceKey.bidNtceNo}-${notice.sourceKey.bidNtceOrd}`}
		title={bidNoticeDisplayName(
			notice.header.noticeName,
			notice.classificationContext.knownClassificationCount,
			notice.classificationContext.selectedBidClsfcNo
		)}
		description={`${bidTypeLabel(notice.header.bidType)} 공고`}
	>
		{#snippet actions()}
			<!-- listHref is validated by the page loader. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a class="button" href={data.listHref}>목록으로</a>
			{#if notice.header.noticeUrl}<a
					class="button primary"
					href={notice.header.noticeUrl}
					target="_blank"
					rel="noreferrer">나라장터 바로가기</a
				>{/if}
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/snippet}
	</PageHeader>

	<BidNoticeClassificationNavigation context={notice.classificationContext} />

	<div class="status-row">
		<div>
			<span>공고 상태</span><strong
				>{bidTypeLabel(notice.header.bidType)} · {notice.sourceKey.bidNtceNo}-{notice.sourceKey
					.bidNtceOrd}</strong
			>
		</div>
		<StatusBadge
			label={bidNoticeStatusLabel(notice.header.status)}
			tone={notice.header.status === 'CANCELLED' ? 'danger' : 'success'}
		/>
	</div>

	<nav class="detail-tabs" aria-label="공고 상세 메뉴">
		{#each tabs as tab (tab.value)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a class:active={visibleTab === tab.value} href={tabHref(tab.value)}>{tab.label}</a>
		{/each}
	</nav>

	{#if tabLoading}
		<PageState
			title="공고 정보를 불러오는 중입니다."
			description="선택한 항목의 최신 정보를 확인하고 있습니다."
		/>
	{:else if visibleTab === 'overview'}
		{#if data.relatedNotices}
			{#await data.relatedNotices}
				{@render overview(notice, null, null, true)}
			{:then relatedOutcome}
				{@render overview(
					notice,
					activeRelatedRetry
						? (activeRelatedRetry.outcome?.section ?? null)
						: relatedOutcome.section,
					activeRelatedRetry ? (activeRelatedRetry.outcome?.error ?? null) : relatedOutcome.error,
					activeRelatedRetry?.loading ?? false
				)}
			{/await}
		{:else}
			{@render overview(notice, null, null, false)}
		{/if}
	{:else if visibleTab === 'purchase-items'}
		<BidNoticePurchaseItems
			section={data.purchaseItems}
			loadError={data.purchaseItemsError}
			baseAmounts={data.baseAmounts}
			baseAmountsError={data.baseAmountsError}
			classificationContext={notice.classificationContext}
			noticeId={notice.id}
			{contextKey}
			canRecollect={canOperate &&
				Boolean(data.management?.availableActions.includes('RECOLLECT_PURCHASE_ITEMS'))}
			onaccepted={refreshCurrentDetail}
		/>
	{:else if visibleTab === 'attachments'}
		<BidNoticeAttachments
			section={data.attachments}
			loadError={data.attachmentsError}
			onretry={() => retrySection('attachments')}
		/>
	{:else if visibleTab === 'bid-results'}
		<BidNoticeBidResults
			{notice}
			section={data.bidResults}
			loadError={data.bidResultsError}
			participants={data.participants}
			participantsError={data.participantsError}
			loading={staysInSameResultModal}
		/>
	{:else if visibleTab === 'operations'}
		<BidNoticeOperations
			noticeId={notice.id}
			management={data.management}
			managementError={data.managementError}
			quality={data.quality}
			qualityError={data.qualityError}
			sourceTraces={data.sourceTraces}
			sourceTracesError={data.sourceTracesError}
			auditEvents={data.auditEvents}
			auditEventsError={data.auditEventsError}
			{canOperate}
			onretry={() => invalidateAll()}
			onaccepted={refreshCurrentDetail}
		/>
	{/if}
{/if}

<style>
	.detail-tabs {
		display: flex;
		gap: 4px;
		margin: 12px 0;
		padding: 5px;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.detail-tabs a {
		flex: 0 0 auto;
		padding: 8px 12px;
		border-radius: 6px;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
	}
	.detail-tabs a.active {
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.status-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin-top: 20px;
		padding: 13px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.status-row span,
	.status-row strong {
		display: block;
	}
	.status-row span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.status-row strong {
		margin-top: 3px;
		font-size: var(--font-size-body-sm);
	}
	.button {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
	}
	.button.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
</style>
