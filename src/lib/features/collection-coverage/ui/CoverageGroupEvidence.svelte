<script lang="ts">
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type {
		CoverageAttempt,
		CoverageEvidence,
		CoverageGroup,
		CoverageInterval,
		CoverageState
	} from '../domain/collection-coverage';
	import {
		coverageGroupLabel,
		coverageStateBadge,
		formatCoverageInstant,
		listCoverageBadge
	} from '../domain/collection-coverage-presentation';
	let {
		groups,
		evidence,
		operation
	}: {
		groups: CoverageGroup[];
		evidence: CoverageEvidence[];
		operation: CoverageState<'BID_NOTICE_LIST'>;
	} = $props();
</script>

{#snippet intervals(title: string, values: CoverageInterval[])}
	<details>
		<summary>{title} · {values.length}개 구간</summary>
		{#if values.length === 0}<p>해당 구간 없음</p>{:else}<ul>
				{#each values as value, index (index)}<li>
						<div>
							{formatCoverageInstant(value.start)} ~ {formatCoverageInstant(value.endExclusive)} KST
						</div>
						<code>[{value.start}, {value.endExclusive})</code>
					</li>{/each}
			</ul>{/if}
	</details>
{/snippet}
{#snippet attemptView(title: string, attempt: CoverageAttempt | null)}
	<div class="attempt">
		<h4>{title}</h4>
		{#if attempt}{@const badge = coverageStateBadge(attempt.status)}
			<p>실행 #{attempt.runId} <StatusBadge {...badge} /></p>
			<p>
				시작: <time datetime={attempt.startedAt}
					>{formatCoverageInstant(attempt.startedAt)} KST</time
				>
			</p>
			<code>[{attempt.windowStart}, {attempt.windowEndExclusive})</code>
		{:else}<p>해당 조건으로 알려진 실행 없음</p>{/if}
	</div>
{/snippet}

<div class="groups">
	{#each groups as group (`${group.sourceOperation}/${group.queryType}`)}
		{@const badge = listCoverageBadge(operation, group.coverageStatus)}
		{@const ids = new Set([
			...group.coveredIntervals.flatMap((interval) => interval.evidenceIds),
			...(group.lastSuccess ? [group.lastSuccess.evidenceId] : [])
		])}
		<article aria-label={`${coverageGroupLabel(group)} 근거`}>
			<header>
				<h3>{coverageGroupLabel(group)}</h3>
				<StatusBadge {...badge} />
			</header>
			<p>현재 진행 실행: {group.activeAttemptCount.toLocaleString('ko-KR')}개</p>
			<div class="intervals">
				{@render intervals('관리 범위', group.managedIntervals)}{@render intervals(
					'확인 대상',
					group.eligibleIntervals
				)}{@render intervals('완료 근거', group.coveredIntervals)}{@render intervals(
					'검증 근거 부족',
					group.missingIntervals
				)}{@render intervals('유예', group.graceIntervals)}{@render intervals(
					'미래',
					group.futureIntervals
				)}
			</div>
			{@render attemptView('최근 시도', group.latestAttempt)}
			{@render attemptView('미인증 시도', group.unverifiedAttempt)}
			<h4>최근 인증</h4>
			{#if group.lastSuccess}<p>{formatCoverageInstant(group.lastSuccess.verifiedAt)} KST</p>
				<p>근거 ID: <code>{group.lastSuccess.evidenceId}</code></p>{:else}<p>
					이 칸에 연결된 최근 인증 없음
				</p>{/if}
			<h4>실제 저장 근거</h4>
			{#if ids.size === 0}<p>연결된 인증 근거 없음 — 공고 0건을 뜻하지 않습니다.</p>{/if}
			{#each evidence.filter((item) => ids.has(item.evidenceId)) as item (item.evidenceId)}
				<details class="evidence">
					<summary
						>실행 #{item.runId} · {item.pageCount.toLocaleString('ko-KR')}페이지 · 원문 {item.totalCount.toLocaleString(
							'ko-KR'
						)}행</summary
					>
					<dl>
						<dt>근거 ID</dt>
						<dd><code>{item.evidenceId}</code></dd>
						<dt>실제 조회 구간 (KST)</dt>
						<dd>
							{formatCoverageInstant(item.windowStart)} ~ {formatCoverageInstant(
								item.windowEndExclusive
							)}
						</dd>
						<dt>원래 UTC 반개구간</dt>
						<dd><code>[{item.windowStart}, {item.windowEndExclusive})</code></dd>
						<dt>검증 시각</dt>
						<dd>
							{formatCoverageInstant(item.verifiedAt)} KST<br /><code>{item.verifiedAt}</code>
						</dd>
						<dt>조회 차원</dt>
						<dd><code>{item.sourceOperation} / {item.queryType}</code></dd>
					</dl>
					<p>원문 행 수는 등록/변경 사이 중복이 가능하며 고유 공고 수가 아닙니다.</p>
				</details>
			{/each}
		</article>
	{/each}
</div>

<style>
	.groups {
		display: grid;
		gap: 16px;
		margin-block: 16px;
	}
	article {
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
		background: var(--surface);
	}
	header {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		align-items: center;
		justify-content: space-between;
	}
	h3 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	h4 {
		margin: 18px 0 8px;
		font-size: var(--font-size-caption);
	}
	p,
	dl,
	li {
		font-size: var(--font-size-caption);
		line-height: 1.7;
		margin: 6px 0;
		overflow-wrap: anywhere;
	}
	code {
		font-size: var(--font-size-caption);
		overflow-wrap: anywhere;
		white-space: normal;
	}
	.intervals {
		display: grid;
		gap: 8px;
	}
	details {
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 10px 12px;
	}
	summary {
		cursor: pointer;
		font-size: var(--font-size-caption);
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	ul {
		margin: 8px 0;
		padding-left: 18px;
	}
	.attempt {
		margin-top: 12px;
	}
	.evidence {
		margin-block: 8px;
	}
	dl {
		display: grid;
		grid-template-columns: minmax(100px, 0.3fr) minmax(0, 1fr);
		gap: 8px;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
	@media (max-width: 560px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
		}
		dd {
			margin-bottom: 8px;
		}
	}
</style>
