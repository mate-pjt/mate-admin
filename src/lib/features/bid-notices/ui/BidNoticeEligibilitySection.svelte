<script lang="ts">
	import type { BidNoticeEligibility } from '../domain/bid-notice';
	import {
		bidNoticeIndustryDisplayLabel,
		booleanFactLabel,
		booleanFactTone,
		optionalBooleanFactLabel,
		optionalBooleanFactTone,
		participationRegionCollectionLabel,
		regionMappingStatusLabel,
		regionMappingStatusTone
	} from '../domain/bid-notice-labels';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let { eligibility }: { eligibility: BidNoticeEligibility } = $props();
	const industryDisplay = $derived(bidNoticeIndustryDisplayLabel(eligibility));
	const regionDisplay = $derived(
		participationRegionCollectionLabel(
			eligibility.participationRegionStatus,
			eligibility.participationRegionDisplayName
		)
	);
</script>

<section aria-labelledby="eligibility-section-title">
	<h2 id="eligibility-section-title">참여 자격</h2>
	<dl>
		<div>
			<dt>참가 지역</dt>
			<dd>
				{regionDisplay}
			</dd>
		</div>
		<div>
			<dt>업종</dt>
			<dd>{industryDisplay}</dd>
		</div>
		<div>
			<dt>지역 제한</dt>
			<dd>
				<StatusBadge
					label={booleanFactLabel(
						eligibility.isLocalRestricted,
						'지역 제한 적용',
						'지역 제한 없음'
					)}
					tone={booleanFactTone(eligibility.isLocalRestricted)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>업종 제한</dt>
			<dd>
				<StatusBadge
					label={booleanFactLabel(
						eligibility.isIndustryRestricted,
						'업종 제한 적용',
						'업종 제한 없음'
					)}
					tone={booleanFactTone(eligibility.isIndustryRestricted)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>현장 설명</dt>
			<dd>
				<StatusBadge
					label={booleanFactLabel(
						eligibility.isSiteExplanationRequired,
						'현장 설명 필요',
						'현장 설명 불필요'
					)}
					tone={booleanFactTone(eligibility.isSiteExplanationRequired)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>PQ 심사</dt>
			<dd>
				<StatusBadge
					label={booleanFactLabel(eligibility.isPqRequired, 'PQ 심사 대상', 'PQ 심사 비대상')}
					tone={booleanFactTone(eligibility.isPqRequired)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>상세입찰</dt>
			<dd>
				<StatusBadge
					label={booleanFactLabel(eligibility.isDetailedBid, '상세입찰 적용', '상세입찰 아님')}
					tone={booleanFactTone(eligibility.isDetailedBid)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>실적경쟁</dt>
			<dd>
				<StatusBadge
					label={optionalBooleanFactLabel(
						eligibility.performanceCompetition,
						'실적경쟁 적용',
						'실적경쟁 아님'
					)}
					tone={optionalBooleanFactTone(eligibility.performanceCompetition)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>제조 자격</dt>
			<dd>
				<StatusBadge
					label={optionalBooleanFactLabel(
						eligibility.manufacturingRestriction,
						'제조 자격 요구',
						'제조 자격 미요구'
					)}
					tone={optionalBooleanFactTone(eligibility.manufacturingRestriction)}
					compact
				/>
			</dd>
		</div>
		<div>
			<dt>상호시장 진출</dt>
			<dd>
				<StatusBadge
					label={optionalBooleanFactLabel(
						eligibility.mutualMarketEntry,
						'상호시장 진출 허용',
						'상호시장 진출 불허'
					)}
					tone={optionalBooleanFactTone(eligibility.mutualMarketEntry)}
					compact
				/>
			</dd>
		</div>
	</dl>
	{#if eligibility.participationRegions.length}
		<div class="region-list">
			{#each eligibility.participationRegions as region (`${region.rawRegionName}-${region.mappingStatus}`)}
				<span
					>{region.name}<StatusBadge
						label={regionMappingStatusLabel(region.mappingStatus)}
						tone={regionMappingStatusTone(region.mappingStatus)}
						compact
					/></span
				>
			{/each}
		</div>
	{/if}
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
	.region-list {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
	}
	.region-list span {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		padding: 7px 9px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
		font-size: var(--font-size-caption);
	}
	@media (max-width: 760px) {
		dl div {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
