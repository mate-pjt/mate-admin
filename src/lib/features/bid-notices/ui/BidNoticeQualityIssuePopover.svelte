<script lang="ts">
	import { toLoadError, type LoadError } from '$lib/api/load-error';
	import { getBidNoticeQualityIssues } from '../api/admin-bid-notice-api';
	import type { BidNoticeQualityIssues } from '../domain/admin-bid-notice';
	import {
		bidNoticeQualitySeverityTone,
		bidNoticeDataQualityLabel,
		bidNoticeDataQualityTone
	} from '../domain/bid-notice-labels';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		bidNoticeId,
		noticeName,
		anchorRect,
		onclose
	}: {
		bidNoticeId: string;
		noticeName: string;
		anchorRect: DOMRect;
		onclose: () => void;
	} = $props();

	let panel = $state<HTMLElement>();
	let quality = $state<BidNoticeQualityIssues | null>(null);
	let loadError = $state<LoadError | null>(null);
	let loading = $state(true);
	let left = $state(12);
	let top = $state(12);

	$effect(() => {
		void loadIssues(bidNoticeId);
	});

	$effect(() => {
		if (!panel) return;
		positionPanel();
		queueMicrotask(positionPanel);
	});

	async function loadIssues(id: string): Promise<void> {
		loading = true;
		loadError = null;
		try {
			quality = await getBidNoticeQualityIssues(fetch, id);
		} catch (error) {
			quality = null;
			loadError = toLoadError(error);
		} finally {
			loading = false;
			queueMicrotask(positionPanel);
		}
	}

	function positionPanel(): void {
		if (!panel) return;
		const margin = 12;
		const gap = 8;
		const panelWidth = panel.offsetWidth;
		const panelHeight = panel.offsetHeight;
		left = Math.min(
			Math.max(margin, anchorRect.right - panelWidth),
			window.innerWidth - panelWidth - margin
		);
		const below = anchorRect.bottom + gap;
		const above = anchorRect.top - panelHeight - gap;
		top = below + panelHeight <= window.innerHeight - margin || above < margin ? below : above;
	}

	function handleWindowClick(event: MouseEvent): void {
		if (panel?.contains(event.target as Node)) return;
		onclose();
	}

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
		}
	}
</script>

<svelte:window
	onclick={handleWindowClick}
	onkeydown={handleKeydown}
	onresize={onclose}
	onscroll={onclose}
/>

<div
	bind:this={panel}
	class="popover"
	style:left={`${left}px`}
	style:top={`${top}px`}
	role="dialog"
	aria-label={`${noticeName} 품질 이슈`}
>
	<header>
		<div>
			<strong>데이터 품질 이슈</strong>
			<small>{noticeName}</small>
		</div>
		<button type="button" aria-label="품질 이슈 닫기" onclick={onclose}>×</button>
	</header>

	{#if loading}
		<p class="state">이슈를 확인하고 있습니다.</p>
	{:else if loadError}
		<div class="state error" role="alert">
			<strong>{loadError.title}</strong>
			<p>{loadError.description}</p>
			<button type="button" onclick={() => loadIssues(bidNoticeId)}>다시 시도</button>
		</div>
	{:else if quality}
		<div class="summary">
			<StatusBadge
				label={bidNoticeDataQualityLabel(quality.status)}
				tone={bidNoticeDataQualityTone(quality.status)}
				compact
			/>
			<span>{quality.issueCount}건</span>
		</div>
		{#if quality.issues.length}
			<div class="issues">
				{#each quality.issues as issue (issue.code)}
					<article>
						<div>
							<StatusBadge
								label={issue.label}
								tone={bidNoticeQualitySeverityTone(issue.severity)}
								compact
							/>
							<code>{issue.code}</code>
						</div>
						<p>{issue.description}</p>
					</article>
				{/each}
			</div>
		{:else}
			<p class="state">현재 확인할 품질 이슈가 없습니다.</p>
		{/if}
	{/if}
</div>

<style>
	.popover {
		position: fixed;
		z-index: 70;
		width: min(380px, calc(100vw - 24px));
		max-height: min(520px, calc(100vh - 24px));
		overflow: auto;
		border: 1px solid var(--grayscale-200);
		border-radius: 8px;
		background: var(--surface);
		box-shadow: 0 16px 48px rgb(15 23 42 / 0.18);
	}
	header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 16px;
		border-bottom: 1px solid var(--grayscale-100);
	}
	header strong,
	header small {
		display: block;
	}
	header strong {
		font-size: var(--font-size-body-sm);
	}
	header small {
		max-width: 280px;
		margin-top: 3px;
		overflow: hidden;
		color: var(--muted);
		font-size: var(--font-size-caption);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	header button {
		display: grid;
		width: 30px;
		height: 30px;
		flex: 0 0 auto;
		place-items: center;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--grayscale-600);
		font-size: 22px;
		cursor: pointer;
	}
	.summary {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 12px 16px 0;
	}
	.summary span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.issues {
		display: grid;
		gap: 8px;
		padding: 12px 16px 16px;
	}
	article {
		padding: 11px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
		background: var(--grayscale-50);
	}
	article > div {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	article code {
		max-width: 190px;
		overflow: hidden;
		color: var(--muted);
		font-size: var(--font-size-caption-sm);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	article p,
	.state p {
		margin: 8px 0 0;
		font-size: var(--font-size-body-sm);
		line-height: 1.5;
	}
	.state {
		margin: 0;
		padding: 20px 16px;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	.state.error {
		color: var(--foreground);
	}
	.state.error button {
		min-height: 34px;
		margin-top: 12px;
		padding: 0 11px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
</style>
