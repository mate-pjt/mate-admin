<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		eyebrow,
		title,
		description,
		actions
	}: {
		eyebrow?: string;
		title: string;
		description?: string;
		actions?: Snippet;
	} = $props();
</script>

<header class="page-header">
	<div>
		{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
		<h1>{title}</h1>
		{#if description}<p class="description">{description}</p>{/if}
	</div>
	{#if actions}
		<div class="actions">{@render actions()}</div>
	{/if}
</header>

<style>
	.page-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 24px;
	}

	.eyebrow {
		margin: 0 0 6px;
		color: var(--primary-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}

	h1 {
		margin: 0;
		font-size: var(--font-size-heading-5);
		font-weight: var(--font-weight-bold);
		line-height: var(--line-height-140);
	}

	.description {
		margin: 8px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		line-height: var(--line-height-140);
	}

	.actions {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		gap: 8px;
	}

	@media (max-width: 760px) {
		.page-header {
			flex-direction: column;
			gap: 14px;
		}
	}
</style>
