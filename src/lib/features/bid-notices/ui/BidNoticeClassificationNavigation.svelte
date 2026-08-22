<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import type { BidNoticeClassificationContext } from '../domain/bid-notice';

	let { context }: { context: BidNoticeClassificationContext } = $props();
	const selected = $derived(context.selectedBidClsfcNo);

	/** 현재 tab과 목록 복귀 URL은 유지하고 하위 공고 전용 상태만 제거해 전체 공고로 이동한다. */
	function overallHref(): string {
		const params = navigationParams();
		params.delete('bidClsfcNo');
		return `?${params.toString()}`;
	}

	/** 다른 분류를 고르면 같은 tab을 유지하되 이전 분류의 결과·pagination state를 넘기지 않는다. */
	function classificationHref(bidClsfcNo: string): string {
		const params = navigationParams();
		params.set('bidClsfcNo', bidClsfcNo);
		return `?${params.toString()}`;
	}

	/** 분류를 바꿀 때 각 section의 page와 모달 회차를 초기화하고 tab·목록 복귀 위치만 보존한다. */
	function navigationParams(): SvelteURLSearchParams {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		for (const key of [
			'purchaseItemPage',
			'participantPage',
			'sourceTracePage',
			'auditEventPage',
			'bidResultId',
			'resultModal'
		]) {
			params.delete(key);
		}
		return params;
	}

	/** 모바일 한 줄 선택기에서 전체/다른 분류를 고르면 desktop 링크와 같은 URL state로 이동한다. */
	async function changeMobileClassification(event: Event): Promise<void> {
		const bidClsfcNo = (event.currentTarget as HTMLSelectElement).value;
		// 두 href helper는 현재 공고의 query-only 안전 경로만 반환한다.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(bidClsfcNo ? classificationHref(bidClsfcNo) : overallHref());
	}
</script>

{#if context.scope === 'CLASSIFICATION' && selected && context.knownClassificationCount >= 2}
	<nav class="classification-navigation" aria-label="공고 분류 이동">
		<div class="breadcrumb">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={overallHref()}>전체 공고</a>
			<span aria-hidden="true">›</span>
			<strong>{selected}분류</strong>
		</div>
		<div class="classification-links" aria-label="분류 변경">
			<span>분류 변경</span>
			{#each context.classifications as classification (classification.bidClsfcNo)}
				{#if classification.bidClsfcNo === selected}
					<span class="current" aria-current="page">{classification.bidClsfcNo}분류</span>
				{:else}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={classificationHref(classification.bidClsfcNo)}>{classification.bidClsfcNo}분류</a
					>
				{/if}
			{/each}
		</div>
		<label class="mobile-classification-select">
			<span>현재 공고 분류</span>
			<select value={selected ?? ''} onchange={changeMobileClassification}>
				<option value="">전체 공고</option>
				{#each context.classifications as classification (classification.bidClsfcNo)}
					<option value={classification.bidClsfcNo}>{classification.bidClsfcNo}분류</option>
				{/each}
			</select>
		</label>
	</nav>
{/if}

<style>
	.classification-navigation {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin-top: 14px;
		padding: 11px 14px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		font-size: var(--font-size-body-sm);
	}
	.breadcrumb,
	.classification-links {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 7px;
	}
	a {
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}
	.classification-links > span:first-child {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.mobile-classification-select {
		display: none;
	}
	.classification-links a,
	.current {
		display: inline-flex;
		min-height: 30px;
		align-items: center;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 999px;
		background: var(--basic-white);
	}
	.current {
		border-color: var(--primary);
		background: var(--primary-100);
		color: var(--primary-800);
		font-weight: var(--font-weight-semibold);
	}
	@media (max-width: 680px) {
		.classification-navigation {
			display: block;
		}
		.breadcrumb,
		.classification-links {
			display: none;
		}
		.mobile-classification-select {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			font-size: var(--font-size-caption);
		}
		.mobile-classification-select select {
			min-width: 0;
			min-height: 36px;
			flex: 1;
			padding: 0 10px;
			border: 1px solid var(--grayscale-300);
			border-radius: 6px;
			background: var(--basic-white);
		}
	}
</style>
