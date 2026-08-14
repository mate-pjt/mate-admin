<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		regionMappingApplicationLabel,
		regionMappingApplicationTone,
		regionMappingConfidenceLabel,
		regionMappingConfidenceTone,
		regionMappingRelationLabel,
		regionMappingReviewStatusLabel,
		regionMappingReviewStatusTone,
		regionMappingValidityLabel,
		regionMappingValidityTone
	} from '$lib/features/region-mappings/domain/region-mapping-labels';
	import type { RegionMappingView } from '$lib/features/region-mappings/domain/region-mapping-query';
	import RegionMappingOverview from '$lib/features/region-mappings/ui/RegionMappingOverview.svelte';
	import { formatDateTime, formatEffectiveDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let now = $state(new Date());

	$effect(() => {
		const timer = window.setInterval(() => {
			now = new Date();
		}, 60_000);
		return () => window.clearInterval(timer);
	});

	const views: Array<{ value: RegionMappingView; label: string; description: string }> = [
		{ value: 'OVERVIEW', label: '현황·구성', description: '버전과 규칙 구성 요약' },
		{ value: 'CURRENT', label: '현재 적용', description: '검색에 실제 적용되는 규칙' },
		{ value: 'REVIEW', label: '검토 대기', description: '승인 또는 거절이 필요한 후보' },
		{ value: 'ALL', label: '전체 매핑', description: '상태와 유효기간을 포함한 전체 규칙' },
		{ value: 'VERSIONS', label: '버전 기록', description: '생성·적용·변경 이력' }
	];

	const selectedView = $derived(views.find((view) => view.value === data.query.view)!);
	const tabHref = (view: RegionMappingView) =>
		`${resolve('/region-mappings')}?view=${encodeURIComponent(view)}`;
	const validityPeriod = (validFrom: string | null, validTo: string | null) =>
		validFrom || validTo
			? `${formatEffectiveDateTime(validFrom)} – ${formatEffectiveDateTime(validTo)}`
			: '제한 없음';
</script>

<PageHeader
	eyebrow="검색 운영"
	title="지역 검색 매핑"
	description="지역 마스터와 검색 확장 규칙의 적용 상태, 구성, 검토 이력을 관리합니다."
>
	{#snippet actions()}<button type="button" onclick={() => invalidateAll()}>새로고침</button
		>{/snippet}
</PageHeader>

<!-- eslint-disable svelte/no-navigation-without-resolve -->
<nav class="workspace-tabs" aria-label="지역 검색 매핑 보기">
	{#each views as view (view.value)}
		<a
			href={tabHref(view.value)}
			aria-current={data.query.view === view.value ? 'page' : undefined}
		>
			<strong>{view.label}</strong>
		</a>
	{/each}
</nav>
<!-- eslint-enable svelte/no-navigation-without-resolve -->

{#if data.query.view === 'OVERVIEW'}
	<RegionMappingOverview />
{:else}
	<section class="panel" aria-labelledby="mapping-list-title">
		<div class="panel-header">
			<div>
				<h2 id="mapping-list-title">{selectedView.label}</h2>
				<p>{selectedView.description}</p>
			</div>
			{#if data.mappings}
				<span>전체 {data.mappings.totalElements.toLocaleString('ko-KR')}건</span>
			{:else if data.apiPending}
				<span class="api-pending">API 연결 전</span>
			{/if}
		</div>

		{#if data.loadError}
			<PageState
				title={data.loadError.title}
				description={data.loadError.description}
				actionLabel="다시 시도"
				onaction={() => invalidateAll()}
			/>
			<Pagination page={0} totalPages={1} totalElements={0} />
		{:else if data.apiPending}
			<PageState
				title={`${selectedView.label} 조회 API 연결 전입니다.`}
				description="화면과 URL 계약은 준비되어 있습니다. Backend 조회 API가 연결되면 실제 데이터와 버전 이력을 표시합니다."
			/>
		{:else if data.mappings}
			{#if data.mappings.items.length}
				<div class="table-region" role="region" aria-label="지역 검색 매핑 후보">
					<table>
						<thead>
							<tr>
								<th scope="col">검색 연결</th>
								<th scope="col">상태·적용</th>
								<th scope="col">관계·신뢰도</th>
								<th scope="col">유효기간</th>
								<th scope="col">출처·근거</th>
								<th scope="col">마지막 갱신</th>
							</tr>
						</thead>
						<tbody>
							{#each data.mappings.items as mapping (mapping.id)}
								<tr>
									<td>
										<a href={resolve(`/region-mappings/${mapping.id}`)}
											>{mapping.searchRegion.name} → {mapping.targetRegion.name}</a
										>
										<small
											>{mapping.searchRegion.code} → {mapping.targetRegion
												.code}{mapping.includeDescendants ? ' · 하위 지역 포함' : ''}</small
										>
									</td>
									<td>
										<div class="badge-stack">
											<StatusBadge
												label={regionMappingReviewStatusLabel(mapping.reviewStatus)}
												tone={regionMappingReviewStatusTone(mapping.reviewStatus)}
												compact
											/>
											<StatusBadge
												label={regionMappingApplicationLabel(mapping, now)}
												tone={regionMappingApplicationTone(mapping, now)}
												compact
											/>
										</div>
									</td>
									<td>
										{regionMappingRelationLabel(mapping.relationType)}
										<small>
											<StatusBadge
												label={`신뢰도 ${regionMappingConfidenceLabel(mapping.confidence)}`}
												tone={regionMappingConfidenceTone(mapping.confidence)}
												compact
											/>
										</small>
									</td>
									<td>
										<StatusBadge
											label={regionMappingValidityLabel(mapping, now)}
											tone={regionMappingValidityTone(mapping, now)}
											compact
										/>
										<small>{validityPeriod(mapping.validFrom, mapping.validTo)}</small>
									</td>
									<td
										>{mapping.source}<small
											>근거 {mapping.evidenceCount.toLocaleString('ko-KR')}건</small
										></td
									>
									<td>{formatDateTime(mapping.updatedAt)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<PageState
					title="검토 대기 중인 지역 매핑이 없습니다."
					description="승인이 필요한 검색 확장 후보가 생기면 표시됩니다."
				/>
			{/if}
			<Pagination
				page={data.mappings.page}
				totalPages={data.mappings.totalPages}
				totalElements={data.mappings.totalElements}
				pageSize={data.mappings.size}
			/>
		{/if}
	</section>
{/if}

<style>
	button {
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}

	.workspace-tabs {
		display: flex;
		gap: 4px;
		margin-top: 24px;
		padding: 5px;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.workspace-tabs a {
		display: flex;
		min-height: 38px;
		align-items: center;
		padding: 0 14px;
		border-radius: 6px;
		color: var(--muted);
		white-space: nowrap;
	}

	.workspace-tabs a[aria-current='page'] {
		background: var(--primary-100);
		color: var(--primary-800);
	}

	.workspace-tabs strong {
		font-size: var(--font-size-body-sm);
	}

	.panel {
		margin-top: 12px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		overflow: hidden;
	}

	.panel-header {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}

	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}

	.panel-header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.panel-header > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.api-pending {
		align-self: flex-start;
		padding: 5px 8px;
		border-radius: 999px;
		background: var(--grayscale-100);
		font-weight: var(--font-weight-semibold);
	}

	.table-region {
		overflow-x: auto;
	}

	table {
		width: 100%;
		min-width: 1120px;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 13px 16px;
		border-bottom: 1px solid var(--grayscale-100);
		text-align: left;
		font-size: var(--font-size-body-sm);
		vertical-align: top;
	}

	th {
		background: var(--grayscale-50);
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
	}

	td a {
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}

	td small {
		display: block;
		margin-top: 5px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.badge-stack {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
	}

	@media (max-width: 850px) {
		.workspace-tabs {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 520px) {
		.workspace-tabs {
			grid-template-columns: 1fr;
		}
	}
</style>
