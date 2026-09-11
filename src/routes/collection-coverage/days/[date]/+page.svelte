<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { goto, invalidateAll } from '$app/navigation';
	import { navigating } from '$app/state';
	import { resolve } from '$app/paths';
	import { hasPermission } from '$lib/features/auth/domain/admin-session';
	import type { CoverageGroupKey } from '$lib/features/collection-coverage/domain/collection-coverage';
	import { coverageSlotRequestSelection } from '$lib/features/collection-coverage/domain/coverage-request-selection';
	import { serializeRangeEntryQuery } from '$lib/features/range-collections/domain/range-collection-entry-query';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import CoverageConfigurationNotice from '$lib/features/collection-coverage/ui/CoverageConfigurationNotice.svelte';
	import CoverageSlotGrid from '$lib/features/collection-coverage/ui/CoverageSlotGrid.svelte';
	import CoverageGroupEvidence from '$lib/features/collection-coverage/ui/CoverageGroupEvidence.svelte';
	import CoverageDetailAcquisition from '$lib/features/collection-coverage/ui/CoverageDetailAcquisition.svelte';
	import {
		coverageBusinessLabels,
		coverageErrorMessage,
		coverageScopeBadge,
		coverageSlotLabel,
		coverageSlotBadge,
		coverageGroupLabel,
		sortCoverageSlots
	} from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import { serializeCoverageUrlQuery } from '$lib/features/collection-coverage/domain/collection-coverage-query';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let refreshing = $state(false);
	let selectedIndex = $state(0);
	const busy = $derived(refreshing || navigating.to !== null);
	const slots = $derived(sortCoverageSlots(data.coverage?.slots ?? []));
	const selected = $derived(slots[selectedIndex]);
	const canOperate = $derived(hasPermission(data.adminSession, 'MANUAL_COLLECTION_OPERATE'));
	/** 선택한 실제 칸과 그 안의 그룹만 넘기며 시각 상한 실패를 렌더링 예외로 내보내지 않는다. */
	function requestEntry(
		group?: CoverageGroupKey
	): { query: string | null; message: string | null } | null {
		if (!canOperate || busy || data.loadError || !data.coverage || !selected) return null;
		if (selected.listCoverage.operation.kind === 'unknown')
			return { query: null, message: '조회 종류가 미확인인 칸으로 요청 입력을 만들 수 없습니다.' };
		try {
			return {
				query: serializeRangeEntryQuery(
					{ page: 0, size: 20 },
					{ kind: 'selection', selection: coverageSlotRequestSelection(selected, group) }
				).toString(),
				message: null
			};
		} catch {
			return {
				query: null,
				message:
					'이 칸의 시각을 요청 입력으로 표현할 수 없습니다. 지원 연도와 기간 경계를 확인해주세요. 범위를 자동으로 바꾸지 않았습니다.'
			};
		}
	}
	const backQuery = $derived(
		data.query
			? serializeCoverageUrlQuery({
					startDate: data.query.startDate,
					endDate: data.query.endDate,
					businessType: data.query.businessType
				})
			: null
	);
	/** 조건이 바뀌면 이전 날짜에서 선택한 칸을 새 날짜의 선택으로 넘기지 않는다. */
	$effect(() => {
		if (data.coverage) selectedIndex = 0;
	});
	/** 업무 선택을 URL로 넘기며 전체 업무는 빈 값 대신 query를 생략한다. */
	async function changeBusiness(event: Event) {
		const params = new SvelteURLSearchParams(backQuery ?? undefined);
		const value = (event.currentTarget as HTMLSelectElement).value;
		if (value) params.set('businessType', value);
		else params.delete('businessType');
		await goto(resolve(`/collection-coverage/days/${data.date}?${params}`));
	}
	/** 한 번에 한 새로고침만 시작하며 화면은 완료된 현재 탐색의 데이터만 표시한다. */
	async function refresh() {
		if (busy) return;
		refreshing = true;
		try {
			await invalidateAll();
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:head><title>{data.date} 수집 범위 · Mate Admin</title></svelte:head>
<a
	class="back"
	href={backQuery ? resolve(`/collection-coverage?${backQuery}`) : resolve('/collection-coverage')}
	>← 날짜별 현황</a
>
<PageHeader
	eyebrow="수집 운영 · Asia/Seoul"
	title={`${data.date} 수집 범위`}
	description="관리 범위, 확인 대상, 완료 근거와 최근 시도는 서로 다른 정보입니다."
>
	{#snippet actions()}<button type="button" onclick={refresh} disabled={busy}>새로고침</button
		>{/snippet}
</PageHeader>
<label class="business"
	>업무<select
		value={data.query?.businessType ?? ''}
		onchange={changeBusiness}
		disabled={busy || data.query === null}
		><option value="">전체 업무</option
		>{#each Object.entries(coverageBusinessLabels) as [value, label] (value)}<option {value}
				>{label}</option
			>{/each}</select
	></label
>
<div aria-busy={busy}>
	{#if busy}<PageState
			title="현황을 불러오는 중입니다."
			description="새 조회가 끝나기 전에는 이전 조건의 근거를 표시하지 않습니다."
		/>
	{:else if data.loadError}{@const error = coverageErrorMessage(data.loadError)}<PageState
			{...error}
			actionLabel={data.loadError.kind === 'query' ? undefined : '다시 조회'}
			onaction={refresh}
		/>
		{#if data.loadError.traceId}<p class="trace">문의 식별자: {data.loadError.traceId}</p>{/if}
	{:else if data.coverage && selected}
		{@const entry = requestEntry()}
		<CoverageConfigurationNotice context={data.coverage} />
		<CoverageSlotGrid {slots} {selectedIndex} onselect={(index) => (selectedIndex = index)} />
		<section id="coverage-selected-slot" aria-labelledby="selected-slot-title">
			<h2 id="selected-slot-title" aria-live="polite">
				{coverageSlotLabel(selected.windowStart, selected.windowEndExclusive)} KST
			</h2>
			<p class="utc"><code>UTC [{selected.windowStart}, {selected.windowEndExclusive})</code></p>
			<div class="badges">
				<StatusBadge {...coverageSlotBadge(selected.listCoverage)} /><StatusBadge
					{...coverageScopeBadge(selected.listCoverage.scopeStatus)}
				/>{#if selected.listCoverage.hasGracePeriod}<StatusBadge
						label="유예 구간 포함"
					/>{/if}{#if selected.listCoverage.hasFuturePeriod}<StatusBadge
						label="미래 구간 포함"
					/>{/if}<span
					>진행 실행 {selected.listCoverage.activeAttemptCount.toLocaleString('ko-KR')}개</span
				>
			</div>
			{#if entry}<div class="request-entry">
					{#if entry.query}<a href={resolve(`/collection-coverage/requests?${entry.query}`)}
							>선택한 30분 범위로 요청 작성</a
						>
						<ul>
							{#each selected.listCoverage.groups as group (`${group.sourceOperation}/${group.queryType}`)}{@const single =
									requestEntry(group)}
								{#if single?.query}<li>
										<a href={resolve(`/collection-coverage/requests?${single.query}`)}
											>{coverageGroupLabel(group)}만 요청 작성</a
										>
									</li>{/if}
							{/each}
						</ul>
					{:else}<button disabled>선택한 30분 범위로 요청 작성</button>
						<p role="status">{entry.message}</p>{/if}
					<p>
						실제 선택 칸과 그룹을 입력으로 전달할 뿐 아직 접수하지 않습니다. 미래·유예 부분을
						자동으로 자르지 않습니다.
					</p>
				</div>{/if}
			<CoverageGroupEvidence
				groups={selected.listCoverage.groups}
				evidence={data.coverage.evidence}
				operation={selected.listCoverage.operation}
			/>
			<CoverageDetailAcquisition detail={selected.detailAcquisition} />
		</section>
	{/if}
</div>

<style>
	.back {
		display: inline-block;
		margin-bottom: 16px;
		color: var(--primary-700);
		text-decoration: underline;
	}
	button,
	select {
		min-height: 40px;
		padding: 8px 14px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: var(--foreground);
	}
	button {
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	.business {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 20px;
		font-size: var(--font-size-caption);
	}
	h2 {
		margin: 28px 0 8px;
		font-size: var(--font-size-heading-9);
	}
	.badges {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		font-size: var(--font-size-caption);
	}
	.utc,
	.trace {
		font-size: var(--font-size-caption);
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.request-entry {
		margin-top: 16px;
		line-height: 1.6;
	}
	.request-entry a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--primary-700);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.request-entry ul {
		margin: 8px 0;
		padding-left: 20px;
	}
</style>
