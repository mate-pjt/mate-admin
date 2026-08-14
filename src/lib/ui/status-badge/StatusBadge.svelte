<script lang="ts">
	import type { StatusTone } from './status-tone';

	let {
		label,
		tone = 'neutral',
		compact = false
	}: { label: string; tone?: StatusTone; compact?: boolean } = $props();
</script>

<span class:compact class="status-badge" data-tone={tone}>
	<span class="status-dot" aria-hidden="true"></span>
	{label}
</span>

<style>
	.status-badge {
		--badge-background: var(--grayscale-100);
		--badge-color: var(--grayscale-700);
		--badge-dot: var(--grayscale-500);

		display: inline-flex;
		min-height: 28px;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: 999px;
		background: var(--badge-background);
		color: var(--badge-color);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
		line-height: 1;
		white-space: nowrap;
	}

	.status-badge.compact {
		min-height: 24px;
		padding-inline: 8px;
	}

	.status-badge[data-tone='info'] {
		--badge-background: var(--primary-100);
		--badge-color: var(--primary-800);
		--badge-dot: var(--primary-400);
	}

	.status-badge[data-tone='success'] {
		--badge-background: #edf9f0;
		--badge-color: var(--success);
		--badge-dot: var(--success);
	}

	.status-badge[data-tone='warning'] {
		--badge-background: #fff7e8;
		--badge-color: var(--warning);
		--badge-dot: var(--warning);
	}

	.status-badge[data-tone='danger'] {
		--badge-background: #fff0f0;
		--badge-color: var(--danger);
		--badge-dot: var(--danger);
	}

	.status-dot {
		width: 6px;
		height: 6px;
		flex: 0 0 auto;
		border-radius: 50%;
		background: var(--badge-dot);
	}
</style>
