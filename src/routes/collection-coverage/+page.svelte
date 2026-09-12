<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { navigating } from '$app/state';
	import { resolve } from '$app/paths';
	import { hasPermission } from '$lib/features/auth/domain/admin-session';
	import { coverageRangeRequestSelection } from '$lib/features/collection-coverage/domain/coverage-request-selection';
	import { serializeRangeEntryQuery } from '$lib/features/range-collections/domain/range-collection-entry-query';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import CoverageFilters from '$lib/features/collection-coverage/ui/CoverageFilters.svelte';
	import CoverageConfigurationNotice from '$lib/features/collection-coverage/ui/CoverageConfigurationNotice.svelte';
	import CoverageDateTable from '$lib/features/collection-coverage/ui/CoverageDateTable.svelte';
	import { coverageErrorMessage } from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let refreshing = $state(false);
	const busy = $derived(refreshing || navigating.to !== null);
	const canOperate = $derived(hasPermission(data.adminSession, 'MANUAL_COLLECTION_OPERATE'));
	const requestEntry = $derived(buildRequestEntry());
	/** 성공한 응답의 실제 날짜·그룹만 입력 URL로 넘기며 전달할 수 없는 상한은 안내로 남긴다. */
	function buildRequestEntry(): { query: string | null; message: string | null } | null {
		if (!canOperate || busy || data.loadError || !data.coverage) return null;
		if (data.coverage.days.some((day) => day.listCoverage.operation.kind === 'unknown'))
			return {
				query: null,
				message: '조회 종류가 미확인인 응답으로 요청 입력을 만들 수 없습니다.'
			};
		try {
			return {
				query: serializeRangeEntryQuery(
					{ page: 0, size: 20 },
					{ kind: 'selection', selection: coverageRangeRequestSelection(data.coverage.selection) }
				).toString(),
				message: null
			};
		} catch {
			return {
				query: null,
				message:
					'이 조회 범위를 요청 입력으로 표현할 수 없습니다. 지원 연도와 기간 경계를 확인해주세요. 범위를 자동으로 바꾸지 않았습니다.'
			};
		}
	}
	/** 입력 조건을 URL로 갱신하고 실제 조회 결과의 소유는 PageLoad에 둔다. */
	async function applyQuery(params: URLSearchParams) {
		await goto(resolve(`/collection-coverage?${params}`));
	}
	/** 중복 새로고침을 막고 새 결과가 준비되기 전에는 이전 조건의 표를 숨긴다. */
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

<svelte:head><title>수집 범위 현황 · Mate Admin</title></svelte:head>
<PageHeader
	eyebrow="수집 운영"
	title="수집 범위 현황"
	description="서울 날짜별 공고 목록의 검증 근거와 실제 실행을 확인합니다."
>
	{#snippet actions()}<button type="button" onclick={refresh} disabled={busy}>새로고침</button
		>{/snippet}
</PageHeader>
<CoverageFilters query={data.query} {busy} onsubmit={applyQuery} />
<div aria-busy={busy}>
	{#if busy}<PageState
			title="현황을 불러오는 중입니다."
			description="새 조회가 끝나기 전에는 이전 조건의 결과를 표시하지 않습니다."
		/>
	{:else if data.loadError}{@const error = coverageErrorMessage(data.loadError)}<PageState
			{...error}
			actionLabel={data.loadError.kind === 'query' ? undefined : '다시 조회'}
			onaction={refresh}
		/>
		{#if data.loadError.traceId}<p class="trace">문의 식별자: {data.loadError.traceId}</p>{/if}
	{:else if data.coverage && data.query}<CoverageConfigurationNotice
			context={data.coverage}
		/><CoverageDateTable coverage={data.coverage} query={data.query} />
		{#if requestEntry}<div class="request-entry">
				{#if requestEntry.query}<a
						href={resolve(`/collection-coverage/requests?${requestEntry.query}`)}
						>이 조회 범위로 요청 작성</a
					>
				{:else}<button disabled>이 조회 범위로 요청 작성</button>
					<p role="status">{requestEntry.message}</p>{/if}
				<p>
					조회된 원래 기간과 그룹을 전달합니다. 31일 초과·미래는 다음 화면에서 직접 수정하며
					자동으로 줄이지 않습니다. 아직 접수하지 않습니다.
				</p>
			</div>{/if}
	{/if}
</div>

<style>
	button {
		min-height: 40px;
		padding: 8px 14px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: var(--foreground);
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	.trace {
		font-size: var(--font-size-caption);
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.request-entry {
		margin-top: 20px;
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
</style>
