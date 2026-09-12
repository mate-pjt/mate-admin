<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { navigating } from '$app/state';
	import { resolve } from '$app/paths';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import RangeRequestDetailPanel from '$lib/features/range-collections/ui/RangeRequestDetailPanel.svelte';
	import { rangeErrorMessage } from '$lib/features/range-collections/domain/range-collection-presentation';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let refreshing = $state(false);
	const busy = $derived(refreshing || navigating.to !== null);
	/** 현재 요청의 두 페이지를 수동으로 한 번 갱신하며 클릭을 중첩하지 않는다. */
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

<svelte:head><title>요청 {data.requestId} · Mate Admin</title></svelte:head>
<a class="back" href={resolve('/collection-coverage/requests')}>← 요청 작성과 목록</a>
<PageHeader
	title={`요청 ${data.requestId}`}
	description="접수 당시 선택과 실제 대상·판정을 구분합니다. 자동 갱신하지 않습니다."
>
	{#snippet actions()}<button type="button" disabled={busy} onclick={refresh}
			>요청 상세 새로고침</button
		>{/snippet}
</PageHeader>
{#if busy}<p role="status">요청 상세를 읽고 있습니다.</p>
{:else if data.result.error}<p role="alert">
		{rangeErrorMessage(data.result.error)}{#if data.result.waitTimedOut}
			30초 응답 대기가 끝났습니다. 수동으로 다시 조회할 수 있습니다.{/if}
	</p>
{:else if data.result.data}<RangeRequestDetailPanel detail={data.result.data} />{/if}

<style>
	.back {
		display: inline-flex;
		min-height: 44px;
		align-items: center;
	}
	button {
		min-height: 44px;
		padding: 10px 14px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
