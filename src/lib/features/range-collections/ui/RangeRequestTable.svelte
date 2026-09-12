<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		parseRangeEntry,
		parseRangeEntryPage,
		serializeRangeEntryQuery
	} from '../domain/range-collection-entry-query';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import { formatCoverageInstant } from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import { rangeReceiptBadge, rangeWindowLabel } from '../domain/range-collection-presentation';
	import type { RangePage, RangeRequest } from '../domain/range-collection';
	let {
		requests,
		canonicalQuery,
		navigationLocked = false
	}: {
		requests: RangePage<RangeRequest>;
		canonicalQuery: string | null;
		navigationLocked?: boolean;
	} = $props();
	/** 실제 주소에 기록한 공개 선택 또는 복구 UUID를 보존하며 목록 페이지 번호만 변경한다. */
	function pageQuery(targetPage: number): string {
		const params = new URLSearchParams(canonicalQuery!);
		return serializeRangeEntryQuery(
			{ ...parseRangeEntryPage(params), page: targetPage },
			parseRangeEntry(params)
		).toString();
	}
</script>

{#if requests.items.length === 0}
	<p>
		{requests.totalElements === 0
			? '접수된 요청이 없습니다.'
			: `요청한 ${requests.page + 1}페이지에는 항목이 없습니다. 전체 ${requests.totalElements}건은 그대로 존재합니다.`}
	</p>
{:else}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (좁은 화면에서 키보드로 표를 가로 스크롤한다.) -->
	<div class="table-scroll" role="region" aria-label="접수 요청 목록 표" tabindex="0">
		<table>
			<thead
				><tr
					><th>요청 ID / 접수</th><th>원래 요청 범위</th><th>상태 / 실제 대상</th><th>상세</th></tr
				></thead
			><tbody>
				{#each requests.items as request (request.requestId)}
					{@const badge = rangeReceiptBadge(request)}
					<tr
						><td
							><strong>{request.requestId}</strong><small
								>{formatCoverageInstant(request.acceptedAt)} KST</small
							></td
						>
						<td
							>{rangeWindowLabel(
								request.normalizedSelection.windowStart,
								request.normalizedSelection.windowEndExclusive
							)}<small
								>{request.normalizedSelection.expectedGroups.length}개 조회 그룹 · 접수 당시 선택</small
							></td
						>
						<td
							><StatusBadge label={badge.label} tone={badge.tone} /><small
								>대상 {request.summary.targetCount}개 · {request.summary.selectionFullyScheduled
									? '선택 전체 접수'
									: '원선택과 접수 부분 구분 필요'}</small
							><small>전체 활성 대상 {request.activeTargetCount}개 · 서버 집계</small></td
						>
						<td
							>{#if navigationLocked}<span>접수 확인 후 이동</span>{:else}<a
									href={resolve(`/collection-coverage/requests/${request.requestId}`)}
									aria-label={`요청 ${request.requestId} 상세`}>상세 보기</a
								>{/if}</td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
{#if navigationLocked}<p>
		미해결 접수를 확인한 뒤 목록 페이지를 이동할 수 있습니다. 목록 새로고침은 접수 상태를 바꾸지
		않습니다.
	</p>
{:else if canonicalQuery === null}<p>
		요청 입력 URL 오류를 먼저 확인해주세요. 잘못된 선택으로 페이지 링크를 만들지 않습니다.
	</p>
{:else if requests.page < Math.max(1, requests.totalPages)}
	<nav class="pagination-scope" aria-label="요청 목록 페이지 이동">
		<span>전체 {requests.totalElements.toLocaleString('ko-KR')}건 · 페이지당 {requests.size}개</span
		>
		<div class="page-links">
			{#if requests.page > 0}<a href={resolve(`/collection-coverage/requests?${pageQuery(0)}`)}
					>목록 첫 페이지로</a
				><a
					href={resolve(`/collection-coverage/requests?${pageQuery(requests.page - 1)}`)}
					aria-label="이전 페이지">이전</a
				>{:else}<span>이전</span>{/if}
			<span aria-current="page"
				>{requests.page + 1} / {Math.max(1, requests.totalPages)} 페이지</span
			>
			{#if requests.page + 1 < requests.totalPages}<a
					href={resolve(`/collection-coverage/requests?${pageQuery(requests.page + 1)}`)}
					aria-label="다음 페이지">다음</a
				>{:else}<span>다음</span>{/if}
		</div>
	</nav>
{:else}<p>
		범위 밖 페이지입니다. <a href={resolve(`/collection-coverage/requests?${pageQuery(0)}`)}
			>목록 첫 페이지로</a
		>
	</p>{/if}

<style>
	.table-scroll {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	table {
		width: 100%;
		min-width: 720px;
		border-collapse: collapse;
		font-size: var(--font-size-body-sm);
	}
	th,
	td {
		padding: 14px;
		text-align: left;
		vertical-align: top;
		border-bottom: 1px solid var(--border);
		line-height: 1.6;
	}
	th {
		background: var(--surface-muted);
	}
	small {
		display: block;
		margin-top: 6px;
		color: var(--muted);
	}
	a {
		display: inline-flex;
		min-height: 44px;
		align-items: center;
		white-space: nowrap;
	}
	.pagination-scope a {
		min-width: 44px;
		min-height: 44px;
	}
	.pagination-scope {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 14px 0;
		flex-wrap: wrap;
	}
	.page-links {
		display: flex;
		gap: 12px;
		align-items: center;
		flex-wrap: wrap;
	}
</style>
