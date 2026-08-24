<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import { formatDateTime } from '$lib/ui/format';
	import { bidNoticeDisplayName } from '../domain/bid-notice-classification';
	import { bidTypeLabel } from '../domain/bid-notice-labels';
	import type { BidNoticeRelatedSlice } from '../domain/bid-notice-related';
	import {
		relatedNoticeProjectAmountLabel,
		relatedNoticeHref,
		relatedNoticeSectionTitle,
		relatedNoticeTextLabel
	} from './BidNoticeRelatedNotices.navigation';

	let {
		section,
		loadError,
		loading,
		listHref,
		onretry
	}: {
		section: BidNoticeRelatedSlice | null;
		loadError: LoadError | null;
		loading: boolean;
		listHref: string;
		onretry: () => void | Promise<void>;
	} = $props();

	const noticeDateLabel = (value: string | null) =>
		value === null ? '미제공' : formatDateTime(value);
</script>

{#if loading}
	<section class="related-state" aria-labelledby="related-notices-loading-title" aria-busy="true">
		<h2 id="related-notices-loading-title">관련 최근공고</h2>
		<p aria-live="polite">현재 공고와 업종 또는 품목이 일치하는 최근공고를 불러오고 있습니다.</p>
	</section>
{:else if loadError}
	<div class="related-state">
		<PageState
			title={loadError.title}
			description={loadError.description}
			actionLabel="다시 시도"
			onaction={onretry}
		/>
	</div>
{:else if !section || section.items.length === 0 || !section.relationType}
	<div class="related-state">
		<PageState
			title="추천 공고가 없습니다."
			description="현재 공고와 업종 또는 품목이 일치하는 진행 중 최근공고가 없습니다."
		/>
	</div>
{:else}
	<section class="related-notices" aria-labelledby="related-notices-title">
		<h2 id="related-notices-title">{relatedNoticeSectionTitle(section.relationType)}</h2>
		<ul>
			{#each section.items as item (item.bidNoticeId)}
				<li>
					<!-- href helper는 resolve()로 내부 route를 만들고 검증된 목록 복귀 query만 넣는다. -->
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a class="related-card" href={relatedNoticeHref(item, listHref)}>
						<div class="card-heading">
							<strong
								>{bidNoticeDisplayName(
									item.noticeName,
									item.knownClassificationCount,
									item.bidClsfcNo
								)}</strong
							>
							<StatusBadge label={bidTypeLabel(item.bidType)} compact />
						</div>
						<dl>
							<div>
								<dt>참가 지역</dt>
								<dd>{relatedNoticeTextLabel(item.participationRegionDisplayName)}</dd>
							</div>
							<div>
								<dt>공고일</dt>
								<dd>{noticeDateLabel(item.noticePublishedAt)}</dd>
							</div>
							<div>
								<dt>사업금액</dt>
								<dd>
									{relatedNoticeProjectAmountLabel(
										item.projectAmount,
										item.projectAmountAvailability
									)}
								</dd>
							</div>
						</dl>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.related-notices,
	.related-state {
		margin-top: 12px;
	}
	.related-notices {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--font-size-body);
	}
	.related-state {
		padding: 24px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.related-state p {
		margin: 6px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.related-card {
		display: block;
		height: 100%;
		padding: 16px;
		border: 1px solid var(--grayscale-200);
		border-radius: 8px;
		background: var(--basic-white);
		transition:
			border-color 120ms ease,
			box-shadow 120ms ease;
	}
	.related-card:hover {
		border-color: var(--primary-300);
		box-shadow: 0 3px 12px rgb(15 23 42 / 8%);
	}
	.related-card:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}
	.card-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}
	.card-heading strong {
		min-width: 0;
		font-size: var(--font-size-body-sm);
		line-height: var(--line-height-140);
		overflow-wrap: anywhere;
	}
	dl {
		margin: 14px 0 0;
	}
	dl div {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 0;
		border-top: 1px solid var(--grayscale-100);
		font-size: var(--font-size-caption);
	}
	dt {
		color: var(--muted);
	}
	dd {
		min-width: 0;
		margin: 0;
		text-align: right;
		overflow-wrap: anywhere;
	}
	@media (max-width: 900px) {
		ul {
			grid-template-columns: 1fr;
		}
	}
</style>
