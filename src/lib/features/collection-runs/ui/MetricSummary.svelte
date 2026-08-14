<script lang="ts">
	import { formatNumber } from '$lib/ui/format';

	let {
		totalRunCount,
		runningRunCount,
		activeJobCount,
		attentionRequiredRunCount
	}: {
		totalRunCount: number;
		runningRunCount: number;
		activeJobCount: number;
		attentionRequiredRunCount: number;
	} = $props();

	const metrics = $derived([
		{
			label: '전체 수집 실행',
			value: totalRunCount,
			caption: '보존된 전체 실행'
		},
		{
			label: '진행 중',
			value: activeJobCount,
			caption: `${formatNumber(runningRunCount)}개 실행에서 처리 중`
		},
		{
			label: '확인 필요',
			value: attentionRequiredRunCount,
			caption: '부분 실패 또는 실패 실행',
			danger: attentionRequiredRunCount > 0
		}
	]);
</script>

<section class="metrics" aria-label="수집 운영 지표">
	{#each metrics as metric (metric.label)}
		<article class:danger={metric.danger} class="metric">
			<span>{metric.label}</span>
			<strong>{formatNumber(metric.value)}</strong>
			<small>{metric.caption}</small>
		</article>
	{/each}
</section>

<style>
	.metrics {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin-top: 28px;
	}

	.metric {
		display: grid;
		min-width: 0;
		min-height: 126px;
		align-content: space-between;
		padding: 18px 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.metric.danger {
		border-color: color-mix(in srgb, var(--danger) 22%, var(--border));
	}

	.metric > span {
		color: var(--grayscale-700);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-medium);
	}

	.metric strong {
		font-size: var(--font-size-heading-5);
		line-height: var(--line-height-140);
	}

	.metric.danger strong {
		color: var(--danger);
	}

	.metric small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}

	@media (max-width: 760px) {
		.metrics {
			grid-template-columns: minmax(0, 1fr);
		}

		.metric {
			min-height: 104px;
		}
	}
</style>
