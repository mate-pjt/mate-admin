<script lang="ts">
	import type { LoadError } from '$lib/api/load-error';
	import type { BidNoticeAuditEvent, PageResult } from '../domain/admin-bid-notice';
	import {
		bidNoticeAdminActionLabel,
		bidNoticeAuditResultLabel,
		bidNoticeAuditResultTone
	} from '../domain/bid-notice-labels';
	import { formatDateTime } from '$lib/ui/format';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';

	let {
		events,
		loadError,
		onretry
	}: {
		events: PageResult<BidNoticeAuditEvent> | null;
		loadError: LoadError | null;
		onretry: () => void;
	} = $props();
</script>

<section>
	<div class="heading">
		<div>
			<h2>감사 기록</h2>
			<p>관리자 명령의 접수와 최종 처리 이력입니다.</p>
		</div>
		{#if events}<strong>{events.totalElements}건</strong>{/if}
	</div>
	{#if loadError}<PageState
			title={loadError.title}
			description={loadError.description}
			actionLabel="다시 시도"
			onaction={onretry}
		/>
	{:else if events}
		{#if events.items.length}<div class="events">
				{#each events.items as event (event.id)}<article>
						<div>
							<strong>{bidNoticeAdminActionLabel(event.action)}</strong><small
								>{event.actorPrincipal} · {formatDateTime(event.occurredAt)}</small
							>
							<p>{event.safeSummary}</p>
							<code>{event.manualExecutionId}{event.errorCode ? ` · ${event.errorCode}` : ''}</code>
						</div>
						<StatusBadge
							label={bidNoticeAuditResultLabel(event.result)}
							tone={bidNoticeAuditResultTone(event.result)}
							compact
						/>
					</article>{/each}
			</div>
		{:else}<p class="empty">감사 기록이 없습니다.</p>{/if}
		<Pagination
			page={events.page}
			totalPages={events.totalPages}
			totalElements={events.totalElements}
			pageSize={events.size}
			queryParam="auditEventPage"
		/>
	{/if}
</section>

<style>
	section {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.heading,
	article {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}
	.heading {
		padding: 18px;
		border-bottom: 1px solid var(--border);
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
	.events {
		display: grid;
		gap: 8px;
		padding: 14px;
	}
	article {
		padding: 12px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
	}
	article small,
	article code {
		display: block;
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	article p {
		margin: 8px 0 0;
		font-size: var(--font-size-body-sm);
	}
	.empty {
		padding: 32px;
		color: var(--muted);
		text-align: center;
	}
</style>
