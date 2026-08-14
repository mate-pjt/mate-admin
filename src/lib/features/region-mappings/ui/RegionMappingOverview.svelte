<script lang="ts">
	import { formatDateTime } from '$lib/ui/format';
	import type { RegionMappingDatasetSummary } from '../domain/region-mapping';

	let {
		overview = null,
		reviewCount = null
	}: {
		overview?: RegionMappingDatasetSummary | null;
		reviewCount?: number | null;
	} = $props();

	const number = (value: number | null | undefined) =>
		value == null ? '—' : value.toLocaleString('ko-KR');
	const total = (values: Record<string, number> | undefined) =>
		values ? Object.values(values).reduce((sum, value) => sum + value, 0) : null;
</script>

<section class="overview" aria-labelledby="mapping-overview-title">
	<div class="section-heading">
		<div>
			<h2 id="mapping-overview-title">데이터셋 현황</h2>
			<p>지역 원본과 검색 매핑 규칙은 서로 다른 버전으로 관리합니다.</p>
		</div>
		{#if !overview}<span class="pending">버전 API 연결 전</span>{/if}
	</div>

	<div class="dataset-grid">
		<article>
			<span>검색 매핑 버전</span>
			<strong>{overview?.mappingVersion ?? '—'}</strong>
			<small
				>규칙 생성 {formatDateTime(overview?.mappingGeneratedAt ?? null)} · 검색 적용
				{formatDateTime(overview?.mappingAppliedAt ?? null)}</small
			>
		</article>
		<article>
			<span>지역 마스터 버전</span>
			<strong>{overview?.regionMasterVersion ?? '—'}</strong>
			<small>검색 매핑 생성에 사용된 원본 버전</small>
		</article>
	</div>

	<div class="metric-grid">
		<article>
			<span>현재 적용</span>
			<strong>{number(overview?.currentAppliedCount)}</strong>
			<small>승인되고 유효한 규칙</small>
		</article>
		<article>
			<span>검토 대기</span>
			<strong>{number(overview?.needsReviewCount ?? reviewCount)}</strong>
			<small
				>{overview
					? '현황 API 실데이터'
					: reviewCount == null
						? '현황 API 연결 전'
						: '검토 API 실데이터'}</small
			>
		</article>
		<article>
			<span>전체 매핑</span>
			<strong>{number(overview?.totalCount)}</strong>
			<small>상태 전체 규칙</small>
		</article>
		<article>
			<span>비활성·만료</span>
			<strong>{number(overview?.inactiveCount)}</strong>
			<small>검색에 적용되지 않음</small>
		</article>
	</div>
</section>

<section class="composition" aria-labelledby="mapping-composition-title">
	<div class="section-heading">
		<div>
			<h2 id="mapping-composition-title">현재 구성</h2>
			<p>관계 유형·신뢰도·하위 지역 포함·출처별 규칙 분포입니다.</p>
		</div>
		{#if !overview}<span class="pending">구성 집계 API 연결 전</span>{/if}
	</div>
	<div class="composition-grid">
		<article>
			<span>관계 유형</span>
			<strong>{number(total(overview?.composition.byRelationType))}</strong>
			<small
				>{#if overview}명칭 {number(overview.composition.byRelationType.RENAMED_OR_RECODED)} · 통합 {number(
						overview.composition.byRelationType.MERGED_OR_RECODED
					)} · 승격 {number(
						overview.composition.byRelationType.ADMIN_PROMOTION_OR_RECODED
					)}{:else}명칭 변경 · 통합 · 행정 승격{/if}</small
			>
		</article>
		<article>
			<span>신뢰도</span>
			<strong>{number(total(overview?.composition.byConfidence))}</strong>
			<small
				>{#if overview}높음 {number(overview.composition.byConfidence.HIGH)} · 중간
					{number(overview.composition.byConfidence.MEDIUM)} · 낮음
					{number(overview.composition.byConfidence.LOW)}{:else}높음 · 중간 · 낮음{/if}</small
			>
		</article>
		<article>
			<span>하위 지역 포함</span>
			<strong>{number(overview?.composition.includeDescendantsCount)}</strong>
			<small>검색 확장 범위 기준</small>
		</article>
		<article>
			<span>출처</span>
			<strong>{overview?.composition.bySource.length ?? '—'}</strong>
			<small>행정 고시 · 공식 변경표 등</small>
		</article>
	</div>
</section>

<style>
	.overview,
	.composition {
		margin-top: 24px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.composition {
		margin-top: 12px;
	}

	.section-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 14px;
	}

	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}

	p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	.pending {
		flex: 0 0 auto;
		padding: 5px 8px;
		border-radius: 999px;
		background: var(--grayscale-100);
		color: var(--grayscale-600);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}

	.dataset-grid,
	.metric-grid,
	.composition-grid {
		display: grid;
		gap: 10px;
	}

	.dataset-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin-bottom: 10px;
	}

	.metric-grid,
	.composition-grid {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}

	article {
		display: grid;
		gap: 5px;
		padding: 14px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
		background: var(--grayscale-50);
	}

	article span,
	article small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	article strong {
		font-size: var(--font-size-heading-9);
	}

	.dataset-grid article strong {
		font-size: var(--font-size-body);
	}

	@media (max-width: 900px) {
		.metric-grid,
		.composition-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 620px) {
		.section-heading {
			flex-direction: column;
		}

		.dataset-grid,
		.metric-grid,
		.composition-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
