<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { collectionOperationLabel } from '$lib/features/collection-runs/domain/collection-run-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import { reprocessJob } from '$lib/features/job-reprocessing/api/job-reprocessing-api';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let pending = $state(false);
	let feedback = $state<{ tone: 'success' | 'danger'; message: string } | null>(null);

	async function submitReprocess(event: SubmitEvent) {
		event.preventDefault();
		if (!data.job || data.job.status !== 'FAILED') return;
		const reason = String(
			new FormData(event.currentTarget as HTMLFormElement).get('reason')
		).trim();
		pending = true;
		feedback = null;
		try {
			const result = await reprocessJob(fetch, data.job.id, reason);
			feedback = {
				tone: 'success',
				message: result.duplicate ? '이미 접수된 재처리 요청입니다.' : '재처리 요청을 접수했습니다.'
			};
			await invalidateAll();
		} catch (error) {
			feedback = {
				tone: 'danger',
				message: error instanceof Error ? error.message : '재처리를 요청하지 못했습니다.'
			};
		} finally {
			pending = false;
		}
	}
</script>

{#if data.loadError}
	<PageHeader eyebrow="수집 운영" title="실패 Job 상세" />
	<PageState title={data.loadError.title} description={data.loadError.description} />
{:else if data.job}
	<PageHeader
		eyebrow={collectionOperationLabel(data.job.payloadType)}
		title={`Job #${data.job.id}`}
		description={data.job.requestKey}
	>
		{#snippet actions()}<a class="button" href={resolve('/failed-jobs')}>실패 목록으로</a>{/snippet}
	</PageHeader>
	<section class="summary">
		<div><span>상태</span><StatusBadge label="실패" tone="danger" /></div>
		<dl>
			<div>
				<dt>수집 실행</dt>
				<dd>{data.job.collectionRunId ? `#${data.job.collectionRunId}` : '—'}</dd>
			</div>
			<div>
				<dt>처리 시도</dt>
				<dd>{formatNumber(data.job.processingAttemptCount)}회</dd>
			</div>
			<div>
				<dt>마지막 처리</dt>
				<dd>{formatDateTime(data.job.updatedAt)}</dd>
			</div>
			<div>
				<dt>item</dt>
				<dd>
					{formatNumber(data.job.succeededItemCount)} 성공 · {formatNumber(
						data.job.failedItemCount
					)} 실패 · {formatNumber(data.job.excludedItemCount)} 제외
				</dd>
			</div>
		</dl>
		{#if data.job.errorMessage}<p class="error">{data.job.errorMessage}</p>{/if}
	</section>

	<section>
		<h2>원문 요약</h2>
		<dl class="detail-grid">
			<div>
				<dt>수집 endpoint</dt>
				<dd>{data.job.rawPayload.sourceEndpoint}</dd>
			</div>
			<div>
				<dt>조회 조건</dt>
				<dd>{data.job.rawPayload.querySummary}</dd>
			</div>
			<div>
				<dt>수신 시각</dt>
				<dd>{formatDateTime(data.job.rawPayload.receivedAt)}</dd>
			</div>
		</dl>
		<details class="raw">
			<summary>원문 미리보기</summary>
			<pre>{data.job.rawPayload.preview}</pre>
			{#if data.job.rawPayload.truncated}<small>보안을 위해 일부만 표시했습니다.</small>{/if}
		</details>
	</section>

	<section>
		<h2>item 실패 내역</h2>
		{#if data.failures?.items.length}<div class="table-region">
				<table>
					<thead
						><tr
							><th>순번</th><th>원천 키</th><th>오류 코드</th><th>필드</th><th>메시지</th><th
								>상태</th
							></tr
						></thead
					>
					<tbody
						>{#each data.failures.items as failure (failure.id)}<tr
								><td>{failure.itemIndex}</td><td>{failure.sourceItemKey ?? '—'}</td><td
									>{failure.errorCode}</td
								><td>{failure.field ?? '—'}</td><td>{failure.message}</td><td
									>{failure.resolutionStatus}</td
								></tr
							>{/each}</tbody
					>
				</table>
			</div>
			<Pagination
				page={data.failures.page}
				totalPages={data.failures.totalPages}
				totalElements={data.failures.totalElements}
				queryParam="failurePage"
			/>
		{:else}<PageState
				title="item 실패 내역이 없습니다."
				description="Job 자체 오류이거나 실패 item이 별도로 기록되지 않았습니다."
			/>{/if}
	</section>

	<section>
		<h2>재처리</h2>
		<form onsubmit={submitReprocess}>
			<label
				><span>재처리 사유</span><textarea
					name="reason"
					required
					maxlength="500"
					placeholder="원인 확인 및 조치 내용을 기록하세요."></textarea></label
			><button class="primary" type="submit" disabled={pending || data.job.status !== 'FAILED'}
				>{pending ? '요청 중…' : '실패 Job 재처리'}</button
			>
		</form>
		{#if feedback}<p
				class:success={feedback.tone === 'success'}
				class:danger={feedback.tone === 'danger'}
				class="feedback"
			>
				{feedback.message}
			</p>{/if}
	</section>

	<section>
		<h2>감사 기록</h2>
		{#if data.auditEvents?.items.length}<div class="audit-list">
				{#each data.auditEvents.items as event (event.id)}<article>
						<div>
							<strong>{event.actorName}</strong><span>{event.action} · {event.result}</span>
						</div>
						<p>{event.summary}</p>
						<time datetime={event.occurredAt}>{formatDateTime(event.occurredAt)}</time>
					</article>{/each}
			</div>{:else}<PageState
				title="감사 기록이 없습니다."
				description="관리자 명령이 실행되면 행위자·시간·대상·결과가 표시됩니다."
			/>{/if}
	</section>
{/if}

<style>
	.button,
	button {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	section {
		margin-top: 16px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--font-size-body);
	}
	.summary > div {
		display: flex;
		justify-content: space-between;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 16px;
		margin: 16px 0 0;
	}
	dl div {
		display: grid;
		gap: 5px;
	}
	dt,
	label span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dd {
		margin: 0;
		font-size: var(--font-size-body-sm);
	}
	.error {
		padding: 12px;
		background: color-mix(in srgb, var(--danger) 8%, white);
		color: var(--danger);
		white-space: pre-wrap;
	}
	.detail-grid {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.raw {
		margin-top: 14px;
	}
	summary {
		color: var(--primary-700);
		cursor: pointer;
	}
	pre {
		max-height: 360px;
		padding: 12px;
		overflow: auto;
		background: var(--grayscale-900);
		color: var(--grayscale-100);
		white-space: pre-wrap;
	}
	.raw small {
		color: var(--muted);
	}
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 880px;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 11px 12px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		font-size: var(--font-size-body-sm);
	}
	th {
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	form {
		display: flex;
		align-items: flex-end;
		gap: 10px;
	}
	form label {
		display: grid;
		flex: 1;
		gap: 6px;
	}
	textarea {
		min-height: 76px;
		padding: 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		resize: vertical;
	}
	button.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	button:disabled {
		opacity: 0.55;
		cursor: wait;
	}
	.feedback {
		padding: 10px;
	}
	.feedback.success {
		color: var(--success);
	}
	.feedback.danger {
		color: var(--danger);
	}
	.audit-list {
		display: grid;
		gap: 8px;
	}
	.audit-list article {
		display: grid;
		grid-template-columns: 180px 1fr auto;
		gap: 16px;
		padding: 12px;
		background: var(--grayscale-50);
		border-radius: 6px;
	}
	.audit-list strong,
	.audit-list span {
		display: block;
	}
	.audit-list span,
	.audit-list time {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.audit-list p {
		margin: 0;
		font-size: var(--font-size-body-sm);
	}
	@media (max-width: 760px) {
		dl,
		.detail-grid {
			grid-template-columns: 1fr;
		}
		form {
			align-items: stretch;
			flex-direction: column;
		}
		.audit-list article {
			grid-template-columns: 1fr;
		}
	}
</style>
