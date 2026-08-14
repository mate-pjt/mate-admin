<script lang="ts">
	import { resolve } from '$app/paths';
	import { invalidateAll } from '$app/navigation';
	import CollectionRunTable from '$lib/features/collection-runs/ui/CollectionRunTable.svelte';
	import MetricSummary from '$lib/features/collection-runs/ui/MetricSummary.svelte';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageHeader
	eyebrow="운영 콘솔"
	title="시스템 개요"
	description="나라장터 수집 실행과 비동기 원문 처리 상태를 한눈에 확인합니다."
>
	{#snippet actions()}
		<button class="refresh-button" type="button" onclick={() => invalidateAll()}>새로고침</button>
	{/snippet}
</PageHeader>

{#if data.loadError}
	<div class="state-wrap">
		<PageState
			title={data.loadError.title}
			description={data.loadError.description}
			actionLabel="다시 시도"
			onaction={() => invalidateAll()}
		/>
	</div>
{:else if data.collectionRuns}
	<MetricSummary {...data.collectionRuns.summary} />

	<section class="data-panel" aria-labelledby="recent-runs-title">
		<div class="panel-header">
			<div>
				<h2 id="recent-runs-title">최근 수집 실행</h2>
				<p>가장 최근에 시작된 실행 6건입니다.</p>
			</div>
			<a href={resolve('/collection-runs')}>전체 보기</a>
		</div>

		{#if data.collectionRuns.items.length > 0}
			<CollectionRunTable items={data.collectionRuns.items} caption="최근 수집 실행" />
		{:else}
			<PageState
				title="아직 수집 실행이 없습니다."
				description="첫 수집이 시작되면 실행 상태와 처리 결과가 여기에 표시됩니다."
			/>
		{/if}
	</section>
{/if}

<style>
	.refresh-button,
	.panel-header a {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--grayscale-800);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}

	.refresh-button:hover,
	.panel-header a:hover {
		background: var(--grayscale-50);
	}

	.state-wrap {
		margin-top: 28px;
	}

	.data-panel {
		margin-top: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		overflow: hidden;
	}

	.panel-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 20px;
		padding: 18px 20px;
		border-bottom: 1px solid var(--border);
	}

	.panel-header h2 {
		margin: 0;
		font-size: var(--font-size-body);
		font-weight: var(--font-weight-semibold);
	}

	.panel-header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}

	@media (max-width: 760px) {
		.panel-header {
			align-items: stretch;
			flex-direction: column;
		}

		.panel-header a {
			width: fit-content;
		}
	}
</style>
