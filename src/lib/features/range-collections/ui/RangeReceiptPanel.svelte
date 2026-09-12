<script lang="ts">
	import { resolve } from '$app/paths';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import {
		coverageGroupLabel,
		formatCoverageInstant
	} from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import {
		rangeDurationLabel,
		rangeCollectionPlanLabel,
		rangeExpectedOperationsLabel,
		rangeReceiptBadge,
		rangeWindowLabel
	} from '../domain/range-collection-presentation';
	import type { RangeRequest } from '../domain/range-collection';
	let { receipt, showDetailLink = true }: { receipt: RangeRequest; showDetailLink?: boolean } =
		$props();
	const badge = $derived(rangeReceiptBadge(receipt));
</script>

<section aria-labelledby="range-receipt-title" class="panel">
	<h2 id="range-receipt-title">요청 접수증</h2>
	<StatusBadge label={badge.label} tone={badge.tone} />
	<p><strong>요청 ID: {receipt.requestId}</strong></p>
	{#if showDetailLink}<a href={resolve(`/collection-coverage/requests/${receipt.requestId}`)}
			>요청 상세 보기</a
		>{/if}
	{#if badge.label === '실행 불필요'}
		<p>접수 당시 선택 전체의 실제 검증 근거가 충족되어 새 실행이 필요하지 않았습니다.</p>
	{:else if badge.label === '처리 종료'}
		<p>
			접수된 요청의 처리가 종료됐습니다. 원래 선택 전체의 수집 성공을 뜻하지 않습니다. 실제 대상별
			결과를 수동 조회해 확인하세요.
		</p>
	{:else}
		<p>
			접수 응답은 실행 완료가 아닙니다. 실제 대상의 연결 상태는 요청 상세를 수동 조회해 확인하세요.
		</p>
	{/if}
	<p>
		{rangeWindowLabel(
			receipt.normalizedSelection.windowStart,
			receipt.normalizedSelection.windowEndExclusive
		)}
	</p>
	<p>{receipt.normalizedSelection.expectedGroups.map(coverageGroupLabel).join(' / ')}</p>
	<dl>
		<dt>접수 시각</dt>
		<dd>{formatCoverageInstant(receipt.acceptedAt)} KST</dd>
		<dt>서버 종료 여부</dt>
		<dd>{receipt.terminal ? '종료로 보고됨' : '종료 아님'}</dd>
		<dt>접수 방식</dt>
		<dd>{receipt.mode.kind === 'known' ? receipt.mode.value : `미지원 (${receipt.mode.raw})`}</dd>
		<dt>수집 범위</dt>
		<dd>{rangeCollectionPlanLabel(receipt)}</dd>
		<dt>수행 계획</dt>
		<dd>{rangeExpectedOperationsLabel(receipt)}</dd>
		<dt>서버 접수 주체</dt>
		<dd>{receipt.actor}</dd>
		<dt>원래 선택</dt>
		<dd>{rangeDurationLabel(receipt.summary.selectedGroupDurationSeconds)}</dd>
		<dt>접수 구간</dt>
		<dd>{rangeDurationLabel(receipt.summary.acceptedGroupDurationSeconds)}</dd>
		<dt>제외 구간</dt>
		<dd>{rangeDurationLabel(receipt.summary.excludedGroupDurationSeconds)}</dd>
		<dt>경합 구간</dt>
		<dd>{rangeDurationLabel(receipt.summary.conflictingGroupDurationSeconds)}</dd>
		<dt>실제 대상 수</dt>
		<dd>{receipt.summary.targetCount}개</dd>
		<dt>전체 활성 대상</dt>
		<dd>{receipt.activeTargetCount}개 · 서버 전체 집계</dd>
		<dt>접수 사유</dt>
		<dd class="reason">{receipt.reason}</dd>
	</dl>
	<p class="muted">
		수행 계획은 상세 정보의 공개·확보 성공을 뜻하지 않습니다. 시간은 그룹별 합산입니다. 접수 당시
		계획이며 현재 수집 근거로 다시 계산하지 않습니다.
	</p>
</section>

<style>
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.panel {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 20px;
		background: var(--surface);
		min-width: 0;
	}
	h2 {
		margin-top: 0;
		font-size: var(--font-size-heading-6);
	}
	p,
	dd {
		overflow-wrap: anywhere;
		line-height: 1.65;
	}
	dl {
		display: grid;
		grid-template-columns: 110px minmax(0, 1fr);
		gap: 10px;
	}
	dt,
	.muted {
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
	.reason {
		white-space: pre-wrap;
	}
	@media (max-width: 500px) {
		.panel {
			padding: 14px;
		}
		dl {
			grid-template-columns: 1fr;
			gap: 5px;
		}
		dd {
			margin-bottom: 8px;
		}
	}
</style>
