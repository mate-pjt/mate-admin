<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import {
		parseRangeDetailQuery,
		serializeRangeDetailQuery
	} from '../domain/range-collection-query';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import {
		coverageGroupLabel,
		formatCoverageInstant
	} from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import type { RangeRequestDetail } from '../domain/range-collection';
	import {
		rangeIntervalReason,
		rangeTargetBadge,
		rangeWindowLabel
	} from '../domain/range-collection-presentation';
	import {
		rangeOperationBadge,
		rangeOperationLabel
	} from '../domain/range-collection-presentation';
	import RangeReceiptPanel from './RangeReceiptPanel.svelte';
	let { detail }: { detail: RangeRequestDetail } = $props();
	/** 다른 영역의 페이지는 유지하면서 범위를 벗어난 목록만 첫 페이지로 되돌린다. */
	function firstPageQuery(key: 'targetPage' | 'intervalPage'): string {
		return serializeRangeDetailQuery({
			...parseRangeDetailQuery(page.url.searchParams),
			[key]: 0
		}).toString();
	}
</script>

<div class="detail">
	<RangeReceiptPanel receipt={detail.request} showDetailLink={false} />
	<section aria-labelledby="range-target-title" class="panel">
		<h2 id="range-target-title">실제 접수 대상</h2>
		<p>
			원래 요청 범위 전체가 아닙니다. 접수 가능했던 실제 구간만 대상으로 남습니다. 전체 {detail
				.targets.totalElements}개 · 응답 페이지 {detail.targets.page + 1}
		</p>
		{#if detail.targets.items.length === 0}<p>
				{detail.targets.totalElements === 0
					? '실행 대상이 없습니다.'
					: '이 페이지에 대상이 없습니다. 다른 페이지의 대상을 0건으로 판단하지 않습니다.'}
			</p>{/if}
		{#each detail.targets.items as target (target.targetId)}
			{@const badge = rangeTargetBadge(target)}
			<article aria-label={`대상 ${target.targetId}`}>
				<h3>대상 ID {target.targetId}</h3>
				<StatusBadge label={badge.label} tone={badge.tone} />
				<p>{rangeWindowLabel(target.windowStart, target.windowEndExclusive)}</p>
				<p>{target.expectedGroups.map(coverageGroupLabel).join(' / ')}</p>
				<dl>
					<dt>대기 기한</dt>
					<dd>{formatCoverageInstant(target.queueDeadlineAt)} KST</dd>
					<dt>서버 종료 여부</dt>
					<dd>{target.terminal ? '종료로 보고됨' : '종료 아님'}</dd>
					<dt>시도 ID</dt>
					<dd>{target.attemptId ?? '연결된 시도 없음'}</dd>
					<dt>실행 ID</dt>
					<dd>{target.runId ?? '연결된 실행 없음'}</dd>
				</dl>
				<section aria-label="최근 시도의 단계별 처리">
					<h4>최근 시도의 단계별 처리</h4>
					<p>원문 처리 작업·행 집계입니다. 공고 수, 상세 값 확보나 공개 여부를 뜻하지 않습니다.</p>
					{#if target.operations === null}
						<p>단계 관측 미제공 — 0건이나 성공으로 판단하지 않습니다.</p>
					{:else if target.operations.length === 0}
						<p>응답에 단계 관측이 없습니다.</p>
					{:else}
						{#each target.operations as operation, index (index)}
							{@const operationBadge = rangeOperationBadge(operation)}
							<div class="operation">
								<h4>{rangeOperationLabel(operation)}</h4>
								<StatusBadge label={operationBadge.label} tone={operationBadge.tone} />
								<p>
									원문 작업 {operation.sourcePayloadCount}개 · 대기/처리 중 {operation.pendingPayloadCount}개
									· 정상 처리 {operation.processedPayloadCount}개 · 부분 처리 {operation.partiallyProcessedPayloadCount}개
									· 실패 {operation.failedPayloadCount}개
								</p>
								<p>원문 행 {operation.itemCount}개 · 실패 행 {operation.failedItemCount}개</p>
							</div>
						{/each}
					{/if}
				</section>
				<details>
					<summary>UTC 원문 구간</summary>
					<p>[{target.windowStart}, {target.windowEndExclusive})</p>
					<p>대기 기한: {target.queueDeadlineAt}</p>
				</details>
			</article>
		{/each}
		{#if detail.targets.page < Math.max(1, detail.targets.totalPages)}<div
				class="pagination-scope"
				role="group"
				aria-label="실제 대상 페이지"
			>
				<Pagination
					page={detail.targets.page}
					totalPages={detail.targets.totalPages}
					totalElements={detail.targets.totalElements}
					pageSize={detail.targets.size}
					queryParam="targetPage"
				/>
			</div>{:else}<p>
				범위 밖 페이지입니다. <a
					href={resolve(
						`/collection-coverage/requests/${detail.request.requestId}?${firstPageQuery('targetPage')}`
					)}>대상 첫 페이지로</a
				>
			</p>{/if}
	</section>
	<section aria-labelledby="range-interval-title" class="panel">
		<h2 id="range-interval-title">접수 당시 판정 구간</h2>
		<p>
			원래 요청 범위와 접수·제외·경합 판정을 별도로 기록한 목록입니다. 선택 구간을 실행 대상으로
			중복 합산하지 않습니다. 전체 {detail.intervals.totalElements}개 · 응답 페이지 {detail
				.intervals.page + 1}
		</p>
		{#if detail.intervals.items.length === 0}<p>
				{detail.intervals.totalElements === 0
					? '판정 구간이 없습니다.'
					: '이 페이지에 판정 구간이 없습니다. 전체 기록은 다른 페이지에 있습니다.'}
			</p>{/if}
		{#each detail.intervals.items as item, index (`${item.kind.kind === 'known' ? item.kind.value : item.kind.raw}/${item.group.sourceOperation}/${item.group.queryType}/${item.start}/${item.endExclusive}/${index}`)}
			<article>
				<h3>
					{coverageGroupLabel(item.group)} · {item.kind.kind === 'unknown'
						? `미지원 종류 (${item.kind.raw})`
						: {
								SELECTED: '원래 요청 범위',
								ACCEPTED: '접수 구간',
								EXCLUDED: '제외 구간',
								CONFLICTING: '경합 구간'
							}[item.kind.value]}
				</h3>
				<p>{rangeIntervalReason(item)}</p>
				<p>{rangeWindowLabel(item.start, item.endExclusive)}</p>
				{#if item.failureCount !== null}<p>누적 실패: {item.failureCount}회</p>{/if}
				{#if item.nextEligibleAt !== null}<p>
						다음 가능 시각: {formatCoverageInstant(item.nextEligibleAt)} KST
					</p>{/if}
				{#if item.targetId !== null}<p>경합 대상 ID: {item.targetId}</p>{/if}
				{#if item.reservationStatus !== null}<p>
						예약 상태: {item.reservationStatus.kind === 'known'
							? item.reservationStatus.value
							: `미지원 (${item.reservationStatus.raw})`}
					</p>{/if}
				<details>
					<summary>UTC 원문 구간</summary>
					<p>[{item.start}, {item.endExclusive})</p>
				</details>
			</article>
		{/each}
		{#if detail.intervals.page < Math.max(1, detail.intervals.totalPages)}<div
				class="pagination-scope"
				role="group"
				aria-label="판정 구간 페이지"
			>
				<Pagination
					page={detail.intervals.page}
					totalPages={detail.intervals.totalPages}
					totalElements={detail.intervals.totalElements}
					pageSize={detail.intervals.size}
					queryParam="intervalPage"
				/>
			</div>{:else}<p>
				범위 밖 페이지입니다. <a
					href={resolve(
						`/collection-coverage/requests/${detail.request.requestId}?${firstPageQuery('intervalPage')}`
					)}>판정 구간 첫 페이지로</a
				>
			</p>{/if}
	</section>
	<p class="muted">
		서버가 보고한 대상별 상태와 연결된 식별자를 표시합니다. 요청 처리 종료는 원래 선택 전체의 수집
		성공을 뜻하지 않습니다. 자동 갱신하지 않습니다.
	</p>
</div>

<style>
	.detail {
		display: grid;
		gap: 20px;
		min-width: 0;
	}
	.panel {
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		min-width: 0;
	}
	h2 {
		margin: 0 0 12px;
		font-size: var(--font-size-heading-6);
	}
	h3 {
		font-size: var(--font-size-body);
		overflow-wrap: anywhere;
	}
	p,
	dd {
		overflow-wrap: anywhere;
		line-height: 1.65;
	}
	article {
		padding: 12px 0;
		border-top: 1px solid var(--border);
	}
	dl {
		display: grid;
		grid-template-columns: 110px minmax(0, 1fr);
		gap: 8px;
	}
	dt,
	.muted {
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
	summary {
		min-height: 44px;
		align-content: center;
		cursor: pointer;
	}
	.pagination-scope :global(a),
	.pagination-scope :global(.current) {
		min-width: 44px;
		min-height: 44px;
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	@media (max-width: 500px) {
		.panel {
			padding: 14px;
		}
		dl {
			grid-template-columns: 1fr;
		}
	}
</style>
