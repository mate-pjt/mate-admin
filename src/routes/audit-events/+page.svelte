<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	eyebrow="운영 보안"
	title="감사 기록"
	description="관리자 변경 명령의 행위자·시간·대상·결과를 확인합니다."
>
	{#snippet actions()}<button class="secondary" type="button" onclick={() => invalidateAll()}
			>새로고침</button
		>{/snippet}
</PageHeader>

<form class="filters" method="GET">
	<label
		><span>명령</span><input
			name="action"
			value={data.query.action ?? ''}
			placeholder="예: JOB_REPROCESS"
		/></label
	>
	<label
		><span>대상</span><select name="targetType" value={data.query.targetType ?? ''}
			><option value="">모든 대상</option><option value="PROCESSING_JOB">처리 Job</option><option
				value="A_VALUE_DEFINITION">A값 정의</option
			><option value="REGION_SEARCH_MAPPING">지역 매핑</option></select
		></label
	>
	<label
		><span>결과</span><select name="result" value={data.query.result ?? ''}
			><option value="">모든 결과</option><option value="SUCCEEDED">성공</option><option
				value="FAILED">실패</option
			><option value="DUPLICATE">중복</option></select
		></label
	>
	<button type="submit">조회</button><a href={resolve('/audit-events')}>초기화</a>
</form>

{#if data.loadError}
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.events}
	<section class="panel">
		<div class="panel-header">
			<h2>변경 명령</h2>
			<span>전체 {data.events.totalElements.toLocaleString('ko-KR')}건</span>
		</div>
		{#if data.events.items.length}<div
				class="table-region"
				role="region"
				aria-label="관리자 감사 기록"
			>
				<table>
					<thead
						><tr
							><th scope="col">시간</th><th scope="col">관리자</th><th scope="col">명령</th><th
								scope="col">대상</th
							><th scope="col">결과</th><th scope="col">요약</th><th scope="col">추적 ID</th></tr
						></thead
					>
					<tbody
						>{#each data.events.items as event (event.id)}<tr>
								<td>{formatDateTime(event.occurredAt)}</td><td
									><strong>{event.actorName}</strong><small>#{event.actorId}</small></td
								><td>{event.action}</td><td>{event.targetType}<small>#{event.targetId}</small></td
								><td
									><StatusBadge
										label={event.result === 'SUCCEEDED'
											? '성공'
											: event.result === 'FAILED'
												? '실패'
												: '중복'}
										tone={event.result === 'SUCCEEDED'
											? 'success'
											: event.result === 'FAILED'
												? 'danger'
												: 'warning'}
									/></td
								><td>{event.summary}</td><td><code>{event.traceId ?? '—'}</code></td>
							</tr>{/each}</tbody
					>
				</table>
			</div>
			<Pagination
				page={data.events.page}
				totalPages={data.events.totalPages}
				totalElements={data.events.totalElements}
			/>
		{:else}<PageState
				title="조건에 맞는 감사 기록이 없습니다."
				description="필터를 초기화하거나 다른 조건을 선택하세요."
			/>{/if}
	</section>
{/if}

<style>
	.secondary,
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
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 8px;
		margin: 24px 0 12px;
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.filters label {
		display: grid;
		gap: 6px;
	}
	.filters span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	input,
	select {
		height: 36px;
		min-width: 170px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
	}
	.filters button {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.panel {
		border: 1px solid var(--border);
		border-radius: 8px;
		overflow: hidden;
	}
	.panel-header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.panel-header span {
		color: var(--muted);
		font-size: var(--font-size-caption);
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
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	code {
		font-size: var(--font-size-caption);
	}
</style>
