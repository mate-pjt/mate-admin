<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidNoticeQualityIssues } from '../domain/admin-bid-notice';
	import {
		bidNoticeDataQualityLabel,
		bidNoticeDataQualityTone,
		bidNoticeQualitySeverityTone
	} from '../domain/bid-notice-labels';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		quality,
		loadError,
		onretry
	}: { quality: BidNoticeQualityIssues | null; loadError: LoadError | null; onretry: () => void } =
		$props();
</script>

<section>
	<div class="heading">
		<div>
			<h2>데이터 품질</h2>
			<p>현재 공고 사실을 기준으로 계산된 점검 결과입니다.</p>
		</div>
		{#if quality}<StatusBadge
				label={bidNoticeDataQualityLabel(quality.status)}
				tone={bidNoticeDataQualityTone(quality.status)}
			/>{/if}
	</div>
	{#if loadError}<PageState
			title={loadError.title}
			description={loadError.description}
			actionLabel="다시 시도"
			onaction={onretry}
		/>
	{:else if quality}
		{#if quality.issues.length}<div class="issues">
				{#each quality.issues as issue (issue.code)}<article>
						<div>
							<StatusBadge
								label={issue.label}
								tone={bidNoticeQualitySeverityTone(issue.severity)}
								compact
							/><code>{issue.code}</code>
						</div>
						<p>{issue.description}</p>
					</article>{/each}
			</div>
		{:else}<p class="empty">확인할 데이터 품질 이슈가 없습니다.</p>{/if}
	{/if}
</section>

<style>
	section {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.heading,
	article > div {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.heading p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.issues {
		display: grid;
		gap: 8px;
		margin-top: 14px;
	}
	article {
		padding: 11px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
	}
	article p {
		margin: 8px 0 0;
		font-size: var(--font-size-body-sm);
	}
	code {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.empty {
		padding: 28px 0;
		color: var(--muted);
		text-align: center;
	}
</style>
