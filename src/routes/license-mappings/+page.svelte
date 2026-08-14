<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import {
		matchReasonLabel,
		reviewStatusLabel,
		type LicenseReviewStatus
	} from '$lib/features/license-mappings/domain/license-mapping';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const tone = (status: LicenseReviewStatus) =>
		status === 'APPROVED' || status === 'AUTO_MAPPED'
			? 'success'
			: status === 'REJECTED'
				? 'neutral'
				: 'warning';
</script>

<PageHeader
	eyebrow="데이터 검토"
	title="업종·면허 매핑"
	description="공고 원문의 면허 표현을 표준 업종 코드에 연결하고 복합 참가 조건을 검토합니다."
/>
<aside class="notice">
	<strong>검토 모델 준비됨</strong><span>승인·제외 명령은 Backend API 연결 후 활성화됩니다.</span>
</aside>
<section class="summary">
	<div><span>검토 대기</span><strong>2</strong><small>오늘 +1</small></div>
	<div><span>자동 매핑률</span><strong>93.8%</strong><small>최근 7일</small></div>
	<div><span>미매핑 표현</span><strong>7</strong><small>공고 21건 영향</small></div>
	<div><span>현재 표준 버전</span><strong>v2026.07</strong><small>2026.07.01 적용</small></div>
</section>
<form class="filters" method="GET">
	<label
		><span>검토 상태</span><select name="status" value={data.query.status}
			><option value="">전체</option
			>{#each Object.entries(reviewStatusLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	><label
		><span>발견 사유</span><select name="reason" value={data.query.reason}
			><option value="">전체</option
			>{#each Object.entries(matchReasonLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	><label class="grow"
		><span>검색</span><input
			name="keyword"
			value={data.query.keyword}
			placeholder="원문 표현, 업종명, 공고 번호"
		/></label
	><button type="submit">조회</button><a href={resolve('/license-mappings?status=NEEDS_REVIEW')}
		>초기화</a
	>
</form>
<section class="panel">
	<header>
		<div>
			<h2>매핑 후보</h2>
			<p>판단 근거와 공고 영향 범위를 함께 확인합니다.</p>
		</div>
		<span>{data.pagination.totalElements}건</span>
	</header>
	{#if data.candidates.length}<div class="table-region">
			<table>
				<thead
					><tr
						><th>원문 면허 표현</th><th>상태·원인</th><th>상위 표준 후보</th><th>조건</th><th
							>영향</th
						><th>최근 발견</th></tr
					></thead
				><tbody
					>{#each data.candidates as item (item.id)}<tr
							><td
								><a class="link" href={resolve(`/license-mappings/${item.id}`)}>{item.rawName}</a
								><small>{item.sourceNoticeNo}</small></td
							><td
								><StatusBadge
									label={reviewStatusLabel[item.status]}
									tone={tone(item.status)}
									compact
								/><small>{matchReasonLabel[item.reason]}</small></td
							><td
								>{#if item.candidates[0]}<strong>{item.candidates[0].name}</strong><small
										>{item.candidates[0].code} · 신뢰도 {Math.round(
											item.candidates[0].score * 100
										)}%</small
									>{:else}후보 없음{/if}</td
							><td><span class="operator">{item.groupOperator}</span></td><td
								>{item.occurrenceCount}개 공고</td
							><td>{formatDateTime(item.lastSeenAt)}</td></tr
						>{/each}</tbody
				>
			</table>
		</div>{:else}<PageState
			title="조건에 맞는 매핑 후보가 없습니다."
			description="필터를 초기화하거나 다른 조건을 선택하세요."
		/>{/if}
	<Pagination
		page={data.pagination.page}
		totalPages={data.pagination.totalPages}
		totalElements={data.pagination.totalElements}
		pageSize={data.pagination.size}
	/>
</section>

<style>
	.notice {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-top: 24px;
		padding: 13px 15px;
		border: 1px solid var(--primary-300);
		border-radius: 8px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.summary {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 10px;
		margin: 16px 0;
	}
	.summary div {
		display: grid;
		gap: 5px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.summary span,
	.summary small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.summary strong {
		font-size: var(--font-size-heading-7);
	}
	.filters {
		display: flex;
		align-items: end;
		gap: 8px;
		margin-bottom: 12px;
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.filters label {
		display: grid;
		gap: 6px;
	}
	.filters label > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: 600;
	}
	.filters .grow {
		flex: 1;
	}
	.filters input,
	.filters select {
		width: 100%;
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
	}
	.filters button,
	.filters a {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: 600;
	}
	.filters button {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.panel {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.panel > header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	header > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 1060px;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 12px 14px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		font-size: var(--font-size-body-sm);
	}
	th {
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	td strong,
	td small {
		display: block;
	}
	td small {
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.link {
		color: var(--primary-700);
		font-weight: 700;
	}
	.operator {
		display: inline-grid;
		min-width: 38px;
		place-items: center;
		padding: 4px 7px;
		border-radius: 5px;
		background: var(--grayscale-100);
		font-size: var(--font-size-caption);
		font-weight: 700;
	}
	@media (max-width: 900px) {
		.summary {
			grid-template-columns: repeat(2, 1fr);
		}
		.filters {
			align-items: stretch;
			flex-direction: column;
		}
		.notice {
			flex-direction: column;
		}
	}
	@media (max-width: 520px) {
		.summary {
			grid-template-columns: 1fr;
		}
	}
</style>
