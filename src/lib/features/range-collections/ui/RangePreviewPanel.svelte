<script lang="ts">
	import type { RangePreview } from '../domain/range-collection';
	import {
		coverageGroupLabel,
		formatCoverageInstant
	} from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import {
		rangeDurationLabel,
		rangeCollectionPlanLabel,
		rangeExpectedOperationsLabel,
		rangeIntervalReason,
		rangeWindowLabel
	} from '../domain/range-collection-presentation';
	import { isKnownRangePreview } from '../domain/range-collection-submission';
	let { preview }: { preview: RangePreview } = $props();
	let pages = $state<Record<string, number>>({});
	const size = 20;
	const sections = $derived([
		{
			key: 'selected',
			title: '원래 선택',
			items: preview.selectedIntervals,
			seconds: preview.summary.selectedGroupDurationSeconds
		},
		{
			key: 'accepted',
			title: '접수 가능',
			items: preview.acceptedIntervals,
			seconds: preview.summary.acceptedGroupDurationSeconds
		},
		{
			key: 'excluded',
			title: '제외',
			items: preview.excludedIntervals,
			seconds: preview.summary.excludedGroupDurationSeconds
		},
		{
			key: 'conflicting',
			title: '경합',
			items: preview.conflictingIntervals,
			seconds: preview.summary.conflictingGroupDurationSeconds
		}
	]);
	/** 전체 계획은 보존하고 긴 구간 목록의 화면 표시만 20개씩 넘긴다. */
	function changePage(key: string, value: number) {
		pages = { ...pages, [key]: value };
	}
</script>

<section aria-labelledby="range-preview-title" class="panel">
	<h2 id="range-preview-title">미리보기: 원선택과 실제 접수 구간</h2>
	<p>
		{rangeWindowLabel(
			preview.normalizedSelection.windowStart,
			preview.normalizedSelection.windowEndExclusive
		)}
	</p>
	<p class="muted">시간은 선택 그룹별 합산입니다. 실제 경과 시간이나 실행(run) 개수가 아닙니다.</p>
	{#if !isKnownRangePreview(preview)}
		<p role="alert" class="warning">미지원 판정이 포함되어 확인·접수할 수 없습니다.</p>
	{/if}
	{#if preview.summary.targetCount === 0 && !preview.noAction}
		<p role="alert" class="warning">
			현재 실행 가능한 구간이 없습니다. 제외·경합 근거를 확인해주세요.
		</p>
	{/if}
	{#if preview.noAction}
		<p class="notice">
			선택 전체의 검증 근거가 충족되어 실행 불필요입니다. 접수 기록만 남기며 새 실행을 만들지
			않습니다.
		</p>
	{:else if !preview.summary.selectionFullyScheduled}
		<p class="notice">
			선택 일부만 접수 가능합니다. 제외·경합 구간은 이번 요청으로 실행되지 않습니다.
		</p>
	{/if}
	<div class="summary">
		{#each sections as section (section.key)}
			<div>
				<strong>{section.title}</strong><span>{rangeDurationLabel(section.seconds)}</span><small
					>{section.items.length}개 구간</small
				>
			</div>
		{/each}
	</div>
	<p>
		실제 접수 대상: <strong>{preview.summary.targetCount}개</strong> · 원천 페이지 크기: {preview.pageSize}
	</p>
	<p>수집 범위: {rangeCollectionPlanLabel(preview)}</p>
	<p>
		수행 계획: {rangeExpectedOperationsLabel(preview)}. 상세 값의 공개·확보 성공을 뜻하지 않습니다.
	</p>
	<p>서버 미리보기 만료: {formatCoverageInstant(preview.expiresAt)} KST</p>
	<p class="muted">
		만료와 근거 변경은 서버가 최종 확인합니다. FORCE도 예약·재시도 대기·검토 필요 제한을 우회하지
		않습니다.
	</p>
	<details>
		<summary>UTC 원문 시각 확인</summary>
		<dl>
			<dt>시작 (포함)</dt>
			<dd>{preview.normalizedSelection.windowStart}</dd>
			<dt>종료 (제외)</dt>
			<dd>{preview.normalizedSelection.windowEndExclusive}</dd>
			<dt>미리보기</dt>
			<dd>{preview.previewedAt}</dd>
			<dt>만료</dt>
			<dd>{preview.expiresAt}</dd>
		</dl>
	</details>
	{#each sections as section (section.key)}
		<details>
			<summary>{section.title} 구간 {section.items.length}개 보기</summary>
			{#if section.items.length === 0}<p>해당 판정 구간 없음</p>{:else}
				<ul>
					{#each section.items.slice((pages[section.key] ?? 0) * size, ((pages[section.key] ?? 0) + 1) * size) as item (item)}
						<li>
							<strong>{coverageGroupLabel(item.group)} · {rangeIntervalReason(item)}</strong><span
								>{rangeWindowLabel(item.start, item.endExclusive)}</span
							>
							<small>UTC [{item.start}, {item.endExclusive})</small>
							{#if item.failureCount !== null}<span>누적 실패 {item.failureCount}회</span>{/if}
							{#if item.nextEligibleAt !== null}<span
									>다음 가능 시각: {formatCoverageInstant(item.nextEligibleAt)} KST</span
								>{/if}
							{#if item.targetId !== null}<span>경합 대상 ID: {item.targetId}</span>{/if}
						</li>
					{/each}
				</ul>
				{#if section.items.length > size}<nav aria-label={`${section.title} 구간 페이지`}>
						<button
							type="button"
							disabled={(pages[section.key] ?? 0) === 0}
							onclick={() => changePage(section.key, (pages[section.key] ?? 0) - 1)}>이전</button
						>
						<span>{(pages[section.key] ?? 0) + 1} / {Math.ceil(section.items.length / size)}</span>
						<button
							type="button"
							disabled={((pages[section.key] ?? 0) + 1) * size >= section.items.length}
							onclick={() => changePage(section.key, (pages[section.key] ?? 0) + 1)}>다음</button
						>
					</nav>{/if}
			{/if}
		</details>
	{/each}
</section>

<style>
	.panel {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 20px;
		background: var(--surface);
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-heading-6);
	}
	p,
	dd,
	li {
		overflow-wrap: anywhere;
		line-height: 1.65;
	}
	.muted,
	small {
		color: var(--muted);
	}
	.notice {
		padding: 12px;
		border-left: 3px solid var(--primary);
		background: var(--surface-muted);
	}
	.warning {
		color: var(--foreground);
		border-left: 3px solid var(--primary);
		padding-left: 12px;
	}
	.summary {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 12px;
	}
	.summary div {
		display: grid;
		gap: 6px;
		padding: 12px;
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	.summary span {
		overflow-wrap: anywhere;
	}
	details {
		border-top: 1px solid var(--border);
		padding: 12px 0;
	}
	summary {
		cursor: pointer;
		min-height: 44px;
		align-content: center;
		font-weight: 600;
	}
	dd {
		margin: 0 0 10px;
	}
	ul {
		padding-left: 18px;
	}
	li {
		margin-bottom: 16px;
	}
	li span,
	li small {
		display: block;
	}
	nav {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	button {
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: inherit;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
		opacity: 0.5;
	}
	@media (max-width: 650px) {
		.summary {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.panel {
			padding: 14px;
		}
	}
</style>
