<script lang="ts">
	let {
		title,
		description,
		actionLabel,
		onaction
	}: {
		title: string;
		description: string;
		actionLabel?: string;
		onaction?: () => void;
	} = $props();
</script>

<section class="page-state" aria-live="polite">
	<div class="state-mark" aria-hidden="true">!</div>
	<h2>{title}</h2>
	<p>{description}</p>
	{#if actionLabel && onaction}
		<button type="button" onclick={onaction}>{actionLabel}</button>
	{/if}
</section>

<style>
	.page-state {
		display: grid;
		min-height: 300px;
		place-items: center;
		align-content: center;
		padding: 48px 24px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		text-align: center;
	}

	.state-mark {
		display: grid;
		width: 36px;
		height: 36px;
		place-items: center;
		margin-bottom: 14px;
		border-radius: 50%;
		background: var(--grayscale-100);
		color: var(--grayscale-600);
		font-weight: var(--font-weight-bold);
	}

	h2 {
		margin: 0;
		font-size: var(--font-size-heading-9);
	}

	p {
		max-width: 440px;
		margin: 8px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		line-height: var(--line-height-140);
	}

	button {
		min-height: 36px;
		margin-top: 18px;
		padding: 0 14px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--grayscale-800);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}

	button:hover {
		background: var(--grayscale-50);
	}
</style>
