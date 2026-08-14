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
	import BidNoticeAttachments from '$lib/features/bid-notices/ui/BidNoticeAttachments.svelte';
	import BidNoticeBidResults from '$lib/features/bid-notices/ui/BidNoticeBidResults.svelte';
	import BidNoticeOperations from '$lib/features/bid-notices/ui/BidNoticeOperations.svelte';
	import BidNoticeOverview from '$lib/features/bid-notices/ui/BidNoticeOverview.svelte';
	import BidNoticePurchaseItems from '$lib/features/bid-notices/ui/BidNoticePurchaseItems.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { BidNoticeDetailTab } from './+page';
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
	const tabLoading = $derived(Boolean(pendingTab && pendingTab !== data.tab));
	const contextKey = $derived(`${data.notice?.id ?? ''}:${data.management?.revision ?? ''}`);
	const canOperate = $derived(hasPermission(data.adminSession, 'BID_NOTICE_OPERATE'));

	function tabHref(tab: BidNoticeDetailTab): string {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.set('tab', tab);
		for (const key of [
			'purchaseItemPage',
			'sourceTracePage',
			'auditEventPage',
			'bidResultId',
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
</script>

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
		title={notice.header.noticeName}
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
		<BidNoticeOverview {notice} />
	{:else if visibleTab === 'purchase-items'}
		<BidNoticePurchaseItems
			section={data.purchaseItems}
			loadError={data.purchaseItemsError}
			noticeId={notice.id}
			{contextKey}
			canRecollect={canOperate &&
				Boolean(data.management?.availableActions.includes('RECOLLECT_PURCHASE_ITEMS'))}
			onretry={() => invalidateAll()}
			onaccepted={refreshCurrentDetail}
		/>
	{:else if visibleTab === 'attachments'}
		<BidNoticeAttachments
			section={data.attachments}
			loadError={data.attachmentsError}
			onretry={() => invalidateAll()}
		/>
	{:else if visibleTab === 'bid-results'}
		<BidNoticeBidResults
			section={data.bidResults}
			loadError={data.bidResultsError}
			participants={data.participants}
			participantsError={data.participantsError}
			onretry={() => invalidateAll()}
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
