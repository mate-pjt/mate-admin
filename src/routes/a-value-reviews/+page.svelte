<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import {
		approveAValueDefinition,
		rejectAValueDefinition,
		retryAValueReprocess
	} from '$lib/features/a-value-reviews/api/a-value-review-api';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let pendingId = $state<string | null>(null);
	let feedback = $state<{ tone: 'success' | 'danger'; message: string } | null>(null);

	async function approve(event: SubmitEvent, id: string) {
		event.preventDefault();
		const form = new FormData(event.currentTarget as HTMLFormElement);
		const inclusionMode = String(form.get('inclusionMode')) as
			'ALWAYS_WHEN_A_APPLIES' | 'SOURCE_FLAG';
		pendingId = id;
		feedback = null;
		try {
			await approveAValueDefinition(fetch, id, {
				componentCode: String(form.get('componentCode')).trim(),
				componentName: String(form.get('componentName')).trim(),
				inclusionMode,
				sourceFlagField:
					inclusionMode === 'SOURCE_FLAG' ? String(form.get('sourceFlagField')).trim() : null,
				effectiveFrom: new Date(String(form.get('effectiveFrom'))).toISOString(),
				effectiveTo: form.get('effectiveTo')
					? new Date(String(form.get('effectiveTo'))).toISOString()
					: null,
				officialSource: String(form.get('officialSource')).trim(),
				officialVersion: String(form.get('officialVersion')).trim() || null
			});
			feedback = { tone: 'success', message: '정의를 승인하고 재처리를 요청했습니다.' };
			await invalidateAll();
		} catch (error) {
			feedback = {
				tone: 'danger',
				message: error instanceof Error ? error.message : '승인하지 못했습니다.'
			};
		} finally {
			pendingId = null;
		}
	}

	async function reject(id: string, form: HTMLFormElement) {
		const reason = String(new FormData(form).get('reason')).trim();
		pendingId = id;
		feedback = null;
		try {
			await rejectAValueDefinition(fetch, id, reason);
			feedback = { tone: 'success', message: '검토 대상을 거절했습니다.' };
			await invalidateAll();
		} catch (error) {
			feedback = {
				tone: 'danger',
				message: error instanceof Error ? error.message : '거절하지 못했습니다.'
			};
		} finally {
			pendingId = null;
		}
	}

	async function retry(requestId: string, id: string) {
		pendingId = id;
		feedback = null;
		try {
			await retryAValueReprocess(fetch, requestId, '관리자 수동 재처리');
			feedback = { tone: 'success', message: '재처리 요청을 다시 시작했습니다.' };
			await invalidateAll();
		} catch (error) {
			feedback = {
				tone: 'danger',
				message: error instanceof Error ? error.message : '재처리를 시작하지 못했습니다.'
			};
		} finally {
			pendingId = null;
		}
	}
</script>

<PageHeader
	eyebrow="데이터 검토"
	title="A값 구성요소"
	description="새로 발견된 A값 구성요소 정의를 검토하고 후속 재처리를 관리합니다."
>
	{#snippet actions()}<button class="secondary" type="button" onclick={() => invalidateAll()}
			>새로고침</button
		>{/snippet}
</PageHeader>

{#if feedback}<p
		class:success={feedback.tone === 'success'}
		class:danger={feedback.tone === 'danger'}
		class="feedback"
		role="status"
	>
		{feedback.message}
	</p>{/if}

{#if data.loadError}
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.targets?.length}
	<div class="review-list">
		{#each data.targets as target (target.id)}
			<article>
				<header>
					<div>
						<span class="field-name">{target.sourceAmountField}</span>
						<h2>{target.componentName ?? '이름 미정 구성요소'}</h2>
					</div>
					<StatusBadge label="검토 필요" tone="warning" />
				</header>
				<dl>
					<div>
						<dt>최초 발견</dt>
						<dd>{formatDateTime(target.firstSeenAt)}</dd>
					</div>
					<div>
						<dt>현재 코드</dt>
						<dd>{target.componentCode ?? '—'}</dd>
					</div>
					<div>
						<dt>중복 감지</dt>
						<dd>{target.duplicate ? '중복 요청' : '신규'}</dd>
					</div>
				</dl>

				<details>
					<summary>승인 정보 입력</summary>
					<form onsubmit={(event) => approve(event, target.id)}>
						<label
							><span>구성요소 코드</span><input
								name="componentCode"
								required
								pattern={'[A-Z][A-Z0-9_]{0,99}'}
								value={target.componentCode ?? ''}
							/></label
						>
						<label
							><span>구성요소 이름</span><input
								name="componentName"
								required
								maxlength="200"
								value={target.componentName ?? ''}
							/></label
						>
						<label
							><span>포함 방식</span><select
								name="inclusionMode"
								value={target.inclusionMode ?? 'ALWAYS_WHEN_A_APPLIES'}
								><option value="ALWAYS_WHEN_A_APPLIES">A 적용 시 항상 포함</option><option
									value="SOURCE_FLAG">원문 flag로 포함</option
								></select
							></label
						>
						<label
							><span>원문 flag 필드</span><input
								name="sourceFlagField"
								maxlength="100"
								value={target.sourceFlagField ?? ''}
							/></label
						>
						<label
							><span>적용 시작</span><input
								name="effectiveFrom"
								type="datetime-local"
								required
							/></label
						>
						<label><span>적용 종료</span><input name="effectiveTo" type="datetime-local" /></label>
						<label class="wide"
							><span>공식 출처</span><input name="officialSource" required maxlength="500" /></label
						>
						<label><span>공식 버전</span><input name="officialVersion" maxlength="100" /></label>
						<button class="primary" type="submit" disabled={pendingId === target.id}
							>{pendingId === target.id ? '처리 중…' : '승인 및 재처리'}</button
						>
					</form>
				</details>

				<form
					class="reject-form"
					onsubmit={(event) => {
						event.preventDefault();
						void reject(target.id, event.currentTarget);
					}}
				>
					<label
						><span>거절 사유</span><input
							name="reason"
							required
							maxlength="500"
							placeholder="감사 기록에 남길 사유"
						/></label
					>
					<button class="danger-button" type="submit" disabled={pendingId === target.id}
						>거절</button
					>
					{#if target.reprocessRequestId}<button
							class="secondary"
							type="button"
							disabled={pendingId === target.id}
							onclick={() => retry(target.reprocessRequestId!, target.id)}>재처리 다시 요청</button
						>{/if}
				</form>
			</article>
		{/each}
	</div>
	{#if data.pagination}
		<Pagination
			page={data.pagination.page}
			totalPages={data.pagination.totalPages}
			totalElements={data.pagination.totalElements}
			pageSize={data.pagination.size}
		/>
	{/if}
{:else}
	<PageState
		title="검토 대기 중인 정의가 없습니다."
		description="새 구성요소가 발견되면 여기에 표시됩니다."
	/>
	{#if data.pagination}
		<Pagination
			page={data.pagination.page}
			totalPages={data.pagination.totalPages}
			totalElements={data.pagination.totalElements}
			pageSize={data.pagination.size}
		/>
	{/if}
{/if}

<style>
	.secondary,
	.primary,
	.danger-button {
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.danger-button {
		border-color: var(--danger);
		color: var(--danger);
	}
	button:disabled {
		cursor: wait;
		opacity: 0.55;
	}
	.feedback {
		margin: 20px 0 0;
		padding: 12px 14px;
		border-radius: 6px;
		font-size: var(--font-size-body-sm);
	}
	.feedback.success {
		background: color-mix(in srgb, var(--success) 10%, white);
		color: var(--success);
	}
	.feedback.danger {
		background: color-mix(in srgb, var(--danger) 10%, white);
		color: var(--danger);
	}
	.review-list {
		display: grid;
		gap: 14px;
		margin-top: 24px;
	}
	article {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
	}
	article header {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	h2 {
		margin: 4px 0 0;
		font-size: var(--font-size-body);
	}
	.field-name {
		color: var(--primary-700);
		font-family: var(--font-mono);
		font-size: var(--font-size-caption);
	}
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: 18px 32px;
		margin: 16px 0;
	}
	dl div {
		display: grid;
		gap: 4px;
	}
	dt,
	label span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	dd {
		margin: 0;
		font-size: var(--font-size-body-sm);
	}
	details {
		padding-top: 14px;
		border-top: 1px solid var(--border);
	}
	summary {
		color: var(--primary-700);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	details form {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin-top: 14px;
	}
	label {
		display: grid;
		gap: 6px;
	}
	input,
	select {
		width: 100%;
		height: 38px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
	}
	.wide {
		grid-column: span 2;
	}
	.reject-form {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		margin-top: 14px;
	}
	.reject-form label {
		flex: 1;
	}
	@media (max-width: 760px) {
		details form {
			grid-template-columns: 1fr;
		}
		.wide {
			grid-column: auto;
		}
		.reject-form {
			align-items: stretch;
			flex-direction: column;
		}
	}
</style>
