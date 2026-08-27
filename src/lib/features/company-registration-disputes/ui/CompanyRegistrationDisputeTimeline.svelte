<script lang="ts">
	import { formatDateTime } from '$lib/ui/format';
	import type { CompanyRegistrationDisputeDetail } from '../domain/company-registration-dispute';
	import { buildCompanyRegistrationDisputeTimeline } from '../domain/company-registration-dispute-timeline';

	let { detail }: { detail: CompanyRegistrationDisputeDetail } = $props();
	let items = $derived(buildCompanyRegistrationDisputeTimeline(detail));
</script>

<section class="panel">
	<header>
		<h2>사건 처리 흐름</h2>
		<p>문의, 이의제기, 회사 처리와 운영 판정을 최신순으로 함께 확인합니다.</p>
	</header>
	<ol>
		{#each items as item (item.id)}
			<li class={item.tone}>
				<span class="marker"></span>
				<div class="event">
					<div>
						<strong>{item.title}</strong><time datetime={item.at}>{formatDateTime(item.at)}</time>
					</div>
					<p>{item.description}</p>
				</div>
			</li>
		{/each}
	</ol>
	{#if detail.contacts.hasMore || detail.decisions.hasMore}
		<p class="bounded">오래된 문의 또는 판정 일부는 Backend 조회 한도에 따라 생략되었습니다.</p>
	{/if}
</section>

<style>
	.panel {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	header h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p,
	.bounded {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	ol {
		display: grid;
		gap: 0;
		margin: 18px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
		display: grid;
		grid-template-columns: 18px 1fr;
		gap: 10px;
		padding-bottom: 18px;
	}
	li:not(:last-child)::before {
		position: absolute;
		top: 12px;
		bottom: 0;
		left: 5px;
		width: 1px;
		background: var(--border);
		content: '';
	}
	.marker {
		z-index: 1;
		width: 11px;
		height: 11px;
		margin-top: 4px;
		border: 2px solid var(--grayscale-400);
		border-radius: 999px;
		background: white;
	}
	li.info .marker {
		border-color: var(--primary);
	}
	li.warning .marker {
		border-color: var(--warning);
	}
	li.danger .marker {
		border-color: var(--danger);
	}
	li.success .marker {
		border-color: var(--success);
	}
	.event > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	.event strong {
		font-size: var(--font-size-body-sm);
	}
	time {
		flex: none;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.event p {
		margin: 5px 0 0;
		color: var(--grayscale-700);
		font-size: var(--font-size-body-sm);
		line-height: 1.55;
		white-space: pre-line;
	}
	.bounded {
		padding: 10px;
		border-radius: 6px;
		background: var(--grayscale-50);
	}
</style>
