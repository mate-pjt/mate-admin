<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import {
		statusLabels,
		targetLabels,
		type ManualCollectionStatus
	} from '$lib/features/manual-collections/domain/manual-collection';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let requestOpen = $state(false);
	let feedback = $state<string | null>(null);
	const tone = (status: ManualCollectionStatus) =>
		status === 'SUCCEEDED'
			? 'success'
			: status === 'FAILED'
				? 'danger'
				: status === 'PARTIAL_FAILED' || status === 'QUEUED'
					? 'warning'
					: 'info';
	function submitRequest(event: SubmitEvent) {
		event.preventDefault();
		requestOpen = false;
		feedback =
			'요청 화면과 입력 검증은 준비되었습니다. Backend 명령 API 연결 후 실제 요청이 등록됩니다.';
	}
</script>

<PageHeader
	eyebrow="운영"
	title="수동 수집"
	description="누락되거나 변경된 공고 데이터를 대상으로 수집·보강을 요청하고 결과를 추적합니다."
>
	{#snippet actions()}<button class="primary" type="button" onclick={() => (requestOpen = true)}
			>새 수집 요청</button
		>{/snippet}
</PageHeader>

<aside class="notice">
	<strong>API 설계용 샘플 화면</strong><span
		>명령 실행은 아직 연결되지 않았습니다. 요청 시 반드시 감사 기록과 멱등성 키를 남겨야 합니다.</span
	>
</aside>
{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}

<section class="summary" aria-label="수동 수집 요약">
	<div><span>오늘 요청</span><strong>42</strong><small>어제 대비 +8</small></div>
	<div><span>실행 중</span><strong>3</strong><small>최장 6분 12초</small></div>
	<div><span>부분 실패</span><strong>2</strong><small>재확인 필요</small></div>
	<div><span>최근 성공률</span><strong>96.4%</strong><small>최근 7일</small></div>
</section>

<form class="filters" method="GET">
	<label
		><span>대상</span><select name="target" value={data.query.target}
			><option value="">전체 대상</option
			>{#each Object.entries(targetLabels) as [value, label] (value)}<option {value}>{label}</option
				>{/each}</select
		></label
	>
	<label
		><span>상태</span><select name="status" value={data.query.status}
			><option value="">전체 상태</option
			>{#each Object.entries(statusLabels) as [value, label] (value)}<option {value}>{label}</option
				>{/each}</select
		></label
	>
	<label class="grow"
		><span>검색</span><input
			name="keyword"
			value={data.query.keyword}
			placeholder="요청 ID, 대상, 요청자, 사유"
		/></label
	>
	<button type="submit">조회</button><a href={resolve('/manual-collections')}>초기화</a>
</form>

<section class="panel">
	<header>
		<div>
			<h2>요청 이력</h2>
			<p>최근 수동 수집 명령과 처리 결과입니다.</p>
		</div>
		<span>전체 {data.pagination.totalElements}건</span>
	</header>
	{#if data.requests.length}<div class="table-region">
			<table>
				<thead
					><tr
						><th>요청 ID·시간</th><th>수집 대상</th><th>요청 사유</th><th>진행</th><th>결과</th><th
							>실행 연결</th
						></tr
					></thead
				><tbody>
					{#each data.requests as request (request.id)}<tr
							><td
								><strong>{request.id}</strong><small
									>{formatDateTime(request.requestedAt)} · {request.requester}</small
								></td
							><td
								><StatusBadge label={targetLabels[request.target]} tone="neutral" compact /><small
									>{request.targetLabel}</small
								></td
							><td>{request.reason}</td><td
								><StatusBadge
									label={statusLabels[request.status]}
									tone={tone(request.status)}
								/><small
									>{request.completedAt ? formatDateTime(request.completedAt) : '처리 중'}</small
								></td
							><td
								><strong>{request.succeededCount}/{request.itemCount} 성공</strong><small
									>{request.failedCount ? `실패 ${request.failedCount}건` : '실패 없음'}</small
								></td
							><td
								>{#if request.collectionRunId}<a
										class="link"
										href={resolve(`/collection-runs/${request.collectionRunId}`)}
										>{request.collectionRunId}</a
									>{:else}—{/if}</td
							></tr
						>{/each}
				</tbody>
			</table>
		</div>{:else}<PageState
			title="조건에 맞는 요청이 없습니다."
			description="필터를 초기화하거나 다른 조건을 선택하세요."
		/>{/if}
	<Pagination
		page={data.pagination.page}
		totalPages={data.pagination.totalPages}
		totalElements={data.pagination.totalElements}
		pageSize={data.pagination.size}
	/>
</section>

{#if requestOpen}<div class="backdrop" role="presentation">
		<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="request-title">
			<header>
				<div>
					<h2 id="request-title">새 수집 요청</h2>
					<p>실제 실행 전 대상을 다시 확인합니다.</p>
				</div>
				<button class="icon" type="button" aria-label="닫기" onclick={() => (requestOpen = false)}
					>×</button
				>
			</header>
			<form onsubmit={submitRequest}>
				<label
					><span>수집 대상</span><select name="target" required
						><option value="">선택</option
						>{#each Object.entries(targetLabels) as [value, label] (value)}<option {value}
								>{label}</option
							>{/each}</select
					></label
				><label
					><span>공고 번호 또는 대상 목록</span><textarea
						name="targets"
						required
						rows="5"
						placeholder="한 줄에 하나씩 입력"></textarea></label
				><label
					><span>요청 사유</span><input
						name="reason"
						required
						maxlength="500"
						placeholder="감사 기록에 남길 사유"
					/></label
				><label class="check"
					><input type="checkbox" required /><span>대상과 영향 범위를 확인했습니다.</span></label
				>
				<footer>
					<button type="button" onclick={() => (requestOpen = false)}>취소</button><button
						class="primary"
						type="submit">요청 검토</button
					>
				</footer>
			</form>
		</div>
	</div>{/if}

<style>
	.primary,
	.filters button,
	.filters a,
	.dialog button {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		justify-content: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.primary,
	.filters button {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.notice {
		display: flex;
		justify-content: space-between;
		gap: 18px;
		margin-top: 24px;
		padding: 13px 15px;
		border: 1px solid var(--primary-300);
		border-radius: 8px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.notice span {
		color: var(--primary-700);
	}
	.feedback {
		padding: 12px 14px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--success) 9%, white);
		color: var(--success);
		font-size: var(--font-size-body-sm);
	}
	.summary {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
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
	.filters label > span,
	.dialog label > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.filters .grow {
		flex: 1;
	}
	.filters input,
	.filters select,
	.dialog input,
	.dialog select,
	.dialog textarea {
		width: 100%;
		min-height: 36px;
		padding: 8px 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
	}
	.panel {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.panel > header,
	.dialog > header {
		display: flex;
		align-items: flex-start;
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
		min-width: 1080px;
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
		font-weight: var(--font-weight-semibold);
	}
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgb(0 0 0/0.42);
	}
	.dialog {
		width: min(100%, 560px);
		overflow: hidden;
		border-radius: 10px;
		background: white;
		box-shadow: 0 18px 60px rgb(0 0 0/0.18);
	}
	.dialog .icon {
		min-width: 36px;
		padding: 0;
		font-size: 24px;
	}
	.dialog form {
		display: grid;
		gap: 14px;
		padding: 18px;
	}
	.dialog label {
		display: grid;
		gap: 6px;
	}
	.dialog .check {
		display: flex;
		align-items: center;
	}
	.dialog .check input {
		width: 16px;
		min-height: 16px;
	}
	.dialog footer {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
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
