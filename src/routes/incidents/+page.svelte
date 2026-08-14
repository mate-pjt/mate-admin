<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let feedback = $state<string | null>(null);
	const severityLabel: Record<string, string> = { CRITICAL: '심각', WARNING: '주의', INFO: '정보' };
	const statusLabel: Record<string, string> = {
		OPEN: '발생',
		INVESTIGATING: '확인 중',
		RESOLVED: '해결'
	};
	const notificationLabel: Record<string, string> = {
		DELIVERED: '전달 완료',
		ACKNOWLEDGED: '확인 완료',
		SUPPRESSED: '발송 제외'
	};
</script>

<PageHeader
	eyebrow="운영"
	title="장애·알림"
	description="수집·처리·데이터 품질 이상을 한곳에서 확인하고 대응 이력을 추적합니다."
/>
<aside class="notice">
	<strong>알림 연결 전</strong><span
		>현재는 운영 흐름 검증용 샘플입니다. 알림 채널, 담당자 지정과 해결 기록 API가 필요합니다.</span
	>
</aside>
{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}
<section class="summary">
	<div><span>현재 장애</span><strong>2</strong><small>심각 1 · 주의 1</small></div>
	<div><span>영향 공고</span><strong>49</strong><small>중복 제외</small></div>
	<div><span>평균 확인 시간</span><strong>6분</strong><small>최근 7일</small></div>
	<div><span>알림 전달률</span><strong>100%</strong><small>발송 대상 기준</small></div>
</section>
<form class="filters" method="GET">
	<label
		><span>상태</span><select name="status" value={data.query.status}
			><option value="">전체</option><option value="OPEN">발생</option><option value="INVESTIGATING"
				>확인 중</option
			><option value="RESOLVED">해결</option></select
		></label
	><label
		><span>심각도</span><select name="severity" value={data.query.severity}
			><option value="">전체</option><option value="CRITICAL">심각</option><option value="WARNING"
				>주의</option
			><option value="INFO">정보</option></select
		></label
	><button type="submit">조회</button><a href={resolve('/incidents')}>초기화</a>
</form>
<section class="panel">
	<header>
		<div>
			<h2>장애 이력</h2>
			<p>최신 상태와 알림 전달 결과를 함께 표시합니다.</p>
		</div>
		<span>{data.pagination.totalElements}건</span>
	</header>
	{#if data.incidents.length}<div class="table-region">
			<table>
				<thead
					><tr
						><th>심각도</th><th>장애</th><th>상태</th><th>영향</th><th>담당자</th><th>알림</th><th
							>최근 갱신</th
						><th>연결</th></tr
					></thead
				><tbody
					>{#each data.incidents as incident (incident.id)}<tr
							><td
								><StatusBadge
									label={severityLabel[incident.severity]}
									tone={incident.severity === 'CRITICAL'
										? 'danger'
										: incident.severity === 'WARNING'
											? 'warning'
											: 'info'}
									compact
								/></td
							><td
								><strong>{incident.title}</strong><small
									>{incident.id} · {incident.source} · 최초 {formatDateTime(
										incident.detectedAt
									)}</small
								></td
							><td
								><StatusBadge
									label={statusLabel[incident.status]}
									tone={incident.status === 'RESOLVED'
										? 'success'
										: incident.status === 'INVESTIGATING'
											? 'info'
											: 'danger'}
									compact
								/></td
							><td>{incident.affected}건</td><td>{incident.owner}</td><td
								>{notificationLabel[incident.notification]}</td
							><td>{formatDateTime(incident.updatedAt)}</td><td
								><a class="link" href={resolve(`/collection-runs/${incident.runId}`)}>실행 보기</a
								><button
									type="button"
									onclick={() =>
										(feedback = `${incident.id} 대응 기록은 Backend API 연결 후 저장됩니다.`)}
									>대응</button
								></td
							></tr
						>{/each}</tbody
				>
			</table>
		</div>{:else}<PageState
			title="조건에 맞는 장애가 없습니다."
			description="필터를 초기화하거나 다른 상태를 선택하세요."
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
		min-width: 170px;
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
		min-width: 1240px;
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
	td:last-child {
		display: flex;
		align-items: center;
		gap: 7px;
	}
	.link {
		color: var(--primary-700);
		font-weight: 600;
		white-space: nowrap;
	}
	@media (max-width: 850px) {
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
