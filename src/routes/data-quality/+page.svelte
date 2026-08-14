<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import {
		qualityStatusLabel,
		severityLabel,
		type QualityIssueStatus,
		type QualitySeverity
	} from '$lib/features/data-quality/domain/data-quality';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let feedback = $state<string | null>(null);
	const severityTone = (value: QualitySeverity) =>
		value === 'CRITICAL' ? 'danger' : value === 'WARNING' ? 'warning' : 'info';
	const statusTone = (value: QualityIssueStatus) =>
		value === 'RESOLVED'
			? 'success'
			: value === 'IGNORED'
				? 'neutral'
				: value === 'INVESTIGATING'
					? 'info'
					: 'warning';
</script>

<PageHeader
	eyebrow="데이터 검토"
	title="데이터 품질"
	description="누락·불일치·보강 지연을 규칙으로 감지하고 영향을 받는 공고를 추적합니다."
/>
<aside class="notice">
	<strong>품질 규칙 초안</strong><span
		>현재 수치는 화면 검증용입니다. 규칙 실행·해결 이력 저장 구조는 Backend에 추가해야 합니다.</span
	>
</aside>
{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}
<section class="summary">
	<div><span>미해결 이슈</span><strong>27</strong><small>심각 6 · 주의 18</small></div>
	<div><span>정상 공고 비율</span><strong>97.2%</strong><small>최근 24시간</small></div>
	<div><span>보강 지연</span><strong>11</strong><small>30분 이상</small></div>
	<div><span>오늘 해결</span><strong>43</strong><small>평균 18분</small></div>
</section>
<section class="coverage">
	<header>
		<div>
			<h2>품질 단계</h2>
			<p>수집 후 사용자 노출 전까지의 필수 점검입니다.</p>
		</div>
	</header>
	<div>
		<span class="done">원문 수집 <strong>99.8%</strong></span><span class="warn"
			>기초금액 <strong>96.1%</strong></span
		><span class="warn">A값 <strong>94.7%</strong></span><span class="done"
			>지역 매핑 <strong>98.3%</strong></span
		><span class="warn">면허 매핑 <strong>93.8%</strong></span><span class="neutral"
			>첨부파일 <strong>연결 전</strong></span
		>
	</div>
</section>
<form class="filters" method="GET">
	<label
		><span>심각도</span><select name="severity" value={data.query.severity}
			><option value="">전체</option
			>{#each Object.entries(severityLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	><label
		><span>상태</span><select name="status" value={data.query.status}
			><option value="">전체</option
			>{#each Object.entries(qualityStatusLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	><label
		><span>검사 규칙</span><select name="rule" value={data.query.rule}
			><option value="">전체 규칙</option>{#each data.rules as [value, label] (value)}<option
					{value}>{label}</option
				>{/each}</select
		></label
	><button type="submit">조회</button><a href={resolve('/data-quality?status=OPEN')}>초기화</a>
</form>
<section class="panel">
	<header>
		<div>
			<h2>품질 이슈</h2>
			<p>공고 단위 감지 결과와 처리 상태입니다.</p>
		</div>
		<span>{data.pagination.totalElements}건</span>
	</header>
	{#if data.issues.length}<div class="table-region">
			<table>
				<thead
					><tr
						><th>심각도</th><th>공고</th><th>감지 규칙</th><th>문제 값</th><th>상태</th><th
							>감지 시각</th
						><th>조치</th></tr
					></thead
				><tbody
					>{#each data.issues as issue (issue.id)}<tr
							><td
								><StatusBadge
									label={severityLabel[issue.severity]}
									tone={severityTone(issue.severity)}
									compact
								/></td
							><td
								><!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
								<a class="link" href={`${resolve(`/bid-notices/${issue.noticeId}`)}?mock=true`}
									>{issue.noticeName}</a
								><small>{issue.noticeNo}</small></td
							><td
								><strong>{issue.ruleName}</strong><small>{issue.ruleCode} · {issue.field}</small
								></td
							><td><code>{issue.value}</code></td><td
								><StatusBadge
									label={qualityStatusLabel[issue.status]}
									tone={statusTone(issue.status)}
									compact
								/></td
							><td>{formatDateTime(issue.detectedAt)}</td><td
								><button
									type="button"
									onclick={() =>
										(feedback = `${issue.id} 상태 변경은 Backend API 연결 후 반영됩니다.`)}
									>처리</button
								></td
							></tr
						>{/each}</tbody
				>
			</table>
		</div>{:else}<PageState
			title="조건에 맞는 품질 이슈가 없습니다."
			description="다른 상태 또는 검사 규칙을 선택하세요."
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
	.feedback {
		padding: 12px 14px;
		border-radius: 6px;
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
	.coverage,
	.panel {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.coverage {
		margin-bottom: 12px;
	}
	.coverage header,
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
	.coverage > div {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 8px;
		padding: 14px;
	}
	.coverage span {
		display: grid;
		gap: 5px;
		padding: 10px;
		border-radius: 6px;
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.coverage span.done {
		border-top: 3px solid var(--success);
	}
	.coverage span.warn {
		border-top: 3px solid var(--warning);
	}
	.coverage span.neutral {
		border-top: 3px solid var(--grayscale-400);
	}
	.coverage strong {
		color: var(--foreground);
		font-size: var(--font-size-body-sm);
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
	.filters select {
		height: 36px;
		min-width: 180px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
	}
	.filters button,
	.filters a,
	td button {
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
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 1180px;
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
	code {
		font-size: var(--font-size-caption);
	}
	@media (max-width: 1000px) {
		.coverage > div {
			grid-template-columns: repeat(3, 1fr);
		}
		.summary {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 720px) {
		.filters {
			align-items: stretch;
			flex-direction: column;
		}
		.filters select {
			width: 100%;
		}
		.notice {
			flex-direction: column;
		}
		.coverage > div {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 520px) {
		.summary {
			grid-template-columns: 1fr;
		}
	}
</style>
