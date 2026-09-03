<script lang="ts">
	import { invalidate, invalidateAll } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { hasPermission } from '$lib/features/auth/domain/admin-session';
	import {
		bidNoticeStatusLabel,
		bidTypeLabel,
		isPurchaseItemCollectionTarget
	} from '$lib/features/bid-notices/domain/bid-notice-labels';
	import { bidNoticeDisplayName } from '$lib/features/bid-notices/domain/bid-notice-classification';
	import BidNoticeAttachments from '$lib/features/bid-notices/ui/BidNoticeAttachments.svelte';
	import BidNoticeBidResults from '$lib/features/bid-notices/ui/BidNoticeBidResults.svelte';
	import BidNoticeOperations from '$lib/features/bid-notices/ui/BidNoticeOperations.svelte';
	import BidNoticeOverview from '$lib/features/bid-notices/ui/BidNoticeOverview.svelte';
	import BidNoticePurchaseItems from '$lib/features/bid-notices/ui/BidNoticePurchaseItems.svelte';
	import BidNoticeRelatedNotices from '$lib/features/bid-notices/ui/BidNoticeRelatedNotices.svelte';
	import BidNoticeClassificationNavigation from '$lib/features/bid-notices/ui/BidNoticeClassificationNavigation.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { BidNoticeDetailTab } from './+page';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tabs = $derived<Array<{ value: BidNoticeDetailTab; label: string }>>([
		{ value: 'overview', label: '공고 정보' },
		{ value: 'recommendations', label: '추천' },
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
	/** 같은 분류의 개찰 회차만 바꿀 때는 열린 창을 유지해 키보드 위치와 화면 흐름이 끊기지 않게 한다. */
	const staysInSameResultModal = $derived(
		Boolean(
			page.url.searchParams.get('bidResultId') &&
			navigating.to?.url.searchParams.get('bidResultId') &&
			navigating.to.url.pathname === page.url.pathname &&
			navigating.to.url.searchParams.get('tab') === page.url.searchParams.get('tab') &&
			navigating.to.url.searchParams.get('bidClsfcNo') === page.url.searchParams.get('bidClsfcNo')
		)
	);
	/** 탭이나 분류가 바뀌는 동안 이전 선택의 내용을 새 화면 내용처럼 보여주지 않는다. */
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
	/** 분류를 바꾸면 이전 분류에서 열었던 재수집 확인과 접수 결과가 따라오지 않게 구분한다. */
	const contextKey = $derived(
		`${data.notice?.id ?? ''}:${data.notice?.classificationContext.selectedBidClsfcNo ?? 'ALL'}:${data.management?.revision ?? ''}`
	);
	const canOperate = $derived(hasPermission(data.adminSession, 'BID_NOTICE_OPERATE'));

	/** 탭을 옮길 때 선택한 분류와 목록 복귀 위치는 유지하고, 이전 탭에서만 쓰던 창과 페이지 값은 지운다. */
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

	/** 한 영역을 다시 불러올 때 이미 정상 표시된 다른 영역은 그대로 둔다. */
	async function retrySection(section: 'base-amounts' | 'attachments') {
		await invalidate(`app:bid-notice:${section}`);
	}
</script>

{#snippet overview()}
	<BidNoticeOverview
		notice={data.notice!}
		baseAmounts={data.baseAmounts}
		baseAmountsError={data.baseAmountsError}
		onbaseretry={() => retrySection('base-amounts')}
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
			<!-- 목록으로 돌아갈 주소는 화면을 불러올 때 현재 사이트의 공고 목록 주소인지 확인한다. -->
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
		<div class="status-badges">
			{#if data.management}
				<StatusBadge
					label={data.management.userPublished ? '사용자 공개됨' : '사용자 공개 전'}
					tone={data.management.userPublished ? 'success' : 'warning'}
				/>
			{/if}
			<StatusBadge
				label={bidNoticeStatusLabel(notice.header.status)}
				tone={notice.header.status === 'CANCELLED' ? 'danger' : 'success'}
			/>
		</div>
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
		{@render overview()}
	{:else if visibleTab === 'recommendations'}
		{#if data.relatedNotices}
			{#await data.relatedNotices}
				<BidNoticeRelatedNotices
					section={null}
					loadError={null}
					loading={true}
					listHref={data.listHref}
					onretry={() => invalidate('app:bid-notice:related-notices')}
				/>
			{:then relatedOutcome}
				<BidNoticeRelatedNotices
					section={relatedOutcome.section}
					loadError={relatedOutcome.error}
					loading={false}
					listHref={data.listHref}
					onretry={() => invalidate('app:bid-notice:related-notices')}
				/>
			{/await}
		{:else}
			<BidNoticeRelatedNotices
				section={null}
				loadError={null}
				loading={false}
				listHref={data.listHref}
				onretry={() => invalidate('app:bid-notice:related-notices')}
			/>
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
	.status-badges {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 8px;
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
