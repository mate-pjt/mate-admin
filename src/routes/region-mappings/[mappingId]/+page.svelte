<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		approveRegionMapping,
		rejectRegionMapping
	} from '$lib/features/region-mappings/api/region-mapping-api';
	import {
		regionMappingApplicationLabel,
		regionMappingApplicationTone,
		regionMappingConfidenceLabel,
		regionMappingConfidenceTone,
		regionMappingRelationLabel,
		regionMappingReviewStatusLabel,
		regionMappingReviewStatusTone,
		regionMappingValidityLabel,
		regionMappingValidityTone
	} from '$lib/features/region-mappings/domain/region-mapping-labels';
	import { formatDateTime, formatEffectiveDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let pending = $state(false);
	let feedback = $state<string | null>(null);
	let now = $state(new Date());

	$effect(() => {
		const timer = window.setInterval(() => {
			now = new Date();
		}, 60_000);
		return () => window.clearInterval(timer);
	});

	const validityPeriod = (validFrom: string | null, validTo: string | null) =>
		validFrom || validTo
			? `${formatEffectiveDateTime(validFrom)} – ${formatEffectiveDateTime(validTo)}`
			: '제한 없음';

	async function decide(action: 'approve' | 'reject', form: HTMLFormElement) {
		if (!data.mapping) return;
		feedback = null;
		const reason = String(new FormData(form).get('reason')).trim();
		if (!form.reportValidity() || !reason) {
			feedback = '처리 사유를 입력해 주세요.';
			return;
		}
		pending = true;
		try {
			if (action === 'approve') await approveRegionMapping(fetch, data.mapping.id, reason);
			else await rejectRegionMapping(fetch, data.mapping.id, reason);
			feedback = action === 'approve' ? '검색 매핑을 승인했습니다.' : '검색 매핑을 거절했습니다.';
			await invalidateAll();
		} catch (error) {
			feedback = error instanceof Error ? error.message : '처리하지 못했습니다.';
		} finally {
			pending = false;
		}
	}
</script>

{#if data.loadError}
	<PageHeader eyebrow="검색 운영" title="지역 매핑 상세" />
	<PageState title={data.loadError.title} description={data.loadError.description} />
{:else if data.mapping}
	<PageHeader
		eyebrow={data.mapping.mappingKey}
		title="지역 검색 매핑 상세"
		description="검색 연결의 적용 상태, 유효기간, 근거와 검토 결과를 확인합니다."
	>
		{#snippet actions()}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a class="button" href={`${resolve('/region-mappings')}?view=REVIEW`}>목록으로</a>{/snippet}
	</PageHeader>
	<div class="mapping-flow">
		<div>
			<span>검색 기준</span><strong>{data.mapping.searchRegion.name}</strong><small
				>{data.mapping.searchRegion.code}</small
			>
		</div>
		<b aria-label="검색에 포함">→</b>
		<div>
			<span>확장 대상</span><strong>{data.mapping.targetRegion.name}</strong><small
				>{data.mapping.targetRegion.code}{data.mapping.includeDescendants
					? ' · 하위 지역 포함'
					: ''}</small
			>
		</div>
	</div>
	<section class="summary">
		<div class="section-heading">
			<h2>운영 정보</h2>
			{#if !data.mapping.mappingVersion}<span>매핑 버전 API 연결 전</span>{/if}
		</div>
		<dl>
			<div>
				<dt>검토 상태</dt>
				<dd>
					<StatusBadge
						label={regionMappingReviewStatusLabel(data.mapping.reviewStatus)}
						tone={regionMappingReviewStatusTone(data.mapping.reviewStatus)}
					/>
				</dd>
			</div>
			<div>
				<dt>검색 적용</dt>
				<dd>
					<StatusBadge
						label={regionMappingApplicationLabel(data.mapping, now)}
						tone={regionMappingApplicationTone(data.mapping, now)}
					/>
				</dd>
			</div>
			<div>
				<dt>유효 상태</dt>
				<dd>
					<StatusBadge
						label={regionMappingValidityLabel(data.mapping, now)}
						tone={regionMappingValidityTone(data.mapping, now)}
					/>
				</dd>
			</div>
			<div>
				<dt>유효기간</dt>
				<dd>{validityPeriod(data.mapping.validFrom, data.mapping.validTo)}</dd>
			</div>
			<div>
				<dt>검색 매핑 버전</dt>
				<dd>
					{data.mapping.mappingVersion ?? '—'}{#if !data.mapping.mappingVersion}
						<small>API 연결 전</small>{/if}
				</dd>
			</div>
			<div>
				<dt>지역 마스터 버전</dt>
				<dd>
					{data.mapping.regionMasterVersion ?? '—'}{#if !data.mapping.regionMasterVersion}
						<small>API 연결 전</small>{/if}
				</dd>
			</div>
			<div>
				<dt>마지막 갱신</dt>
				<dd>{formatDateTime(data.mapping.updatedAt)}</dd>
			</div>
			<div>
				<dt>관계</dt>
				<dd>{regionMappingRelationLabel(data.mapping.relationType)}</dd>
			</div>
			<div>
				<dt>신뢰도</dt>
				<dd>
					<StatusBadge
						label={regionMappingConfidenceLabel(data.mapping.confidence)}
						tone={regionMappingConfidenceTone(data.mapping.confidence)}
					/>
				</dd>
			</div>
			<div>
				<dt>출처</dt>
				<dd>{data.mapping.source}</dd>
			</div>
			<div>
				<dt>출처 상세</dt>
				<dd>{data.mapping.sourceDetail ?? '—'}</dd>
			</div>
			<div>
				<dt>비고</dt>
				<dd>{data.mapping.note ?? '—'}</dd>
			</div>
		</dl>
	</section>
	<section class="evidence">
		<h2>근거와 연결 경로</h2>
		{#if data.mapping.evidences.length}
			{#each data.mapping.evidences as item (item.id)}
				<article>
					<header>
						<strong>근거 #{item.evidenceNo}</strong><StatusBadge
							label={regionMappingConfidenceLabel(item.confidence)}
							tone={regionMappingConfidenceTone(item.confidence)}
						/>
					</header>
					<p>{item.detail}</p>
					{#if item.route}<pre>{item.route}</pre>{/if}<small
						>{item.source}{item.sourceFile ? ` · ${item.sourceFile}` : ''}{item.sourceRow
							? `:${item.sourceRow}`
							: ''}</small
					>
				</article>
			{/each}
		{:else}
			<p class="empty-evidence">등록된 근거가 없습니다.</p>
		{/if}
	</section>
	{#if data.mapping.reviewStatus === 'NEEDS_REVIEW'}
		<form
			class="decision"
			onsubmit={(event) => {
				event.preventDefault();
			}}
		>
			<div class="section-heading">
				<div>
					<h2>검토 결정</h2>
					<p>
						{#if regionMappingValidityLabel(data.mapping, now) === '적용 예정'}
							승인된 규칙은 유효 시작일 이후 적용될 수 있습니다.
						{:else if regionMappingValidityLabel(data.mapping, now) === '기간 만료'}
							유효기간이 만료되어 승인해도 현재 검색에는 적용되지 않습니다.
						{:else}
							승인 결과와 Backend의 적용 판정에 따라 검색 상태가 갱신됩니다.
						{/if}
					</p>
				</div>
			</div>
			<label
				><span>처리 사유</span><textarea
					name="reason"
					required
					maxlength="500"
					placeholder="승인 또는 거절 근거를 기록하세요."></textarea></label
			>
			<div class="decision-actions">
				<button
					class="reject"
					type="button"
					disabled={pending}
					onclick={(event) => decide('reject', event.currentTarget.form!)}>거절</button
				>
				<button
					class="approve"
					type="button"
					disabled={pending}
					onclick={(event) => decide('approve', event.currentTarget.form!)}
					>{pending ? '처리 중…' : '승인'}</button
				>
			</div>
		</form>
	{:else}
		<section class="decision-complete">
			<div>
				<h2>검토 완료</h2>
				<p>
					현재 상태는 {regionMappingReviewStatusLabel(data.mapping.reviewStatus)}이며,
					{regionMappingApplicationLabel(data.mapping, now)}입니다.
				</p>
			</div>
			<StatusBadge
				label={regionMappingReviewStatusLabel(data.mapping.reviewStatus)}
				tone={regionMappingReviewStatusTone(data.mapping.reviewStatus)}
			/>
		</section>
	{/if}
	{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}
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
	.mapping-flow {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 24px;
		margin-top: 24px;
		padding: 24px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.mapping-flow div {
		display: grid;
		gap: 5px;
	}
	.mapping-flow span,
	.mapping-flow small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.mapping-flow b {
		color: var(--primary-700);
		font-size: 28px;
	}
	.summary,
	.evidence,
	.decision,
	.decision-complete {
		margin-top: 16px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--font-size-body);
	}
	.section-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 14px;
	}
	.section-heading h2 {
		margin: 0;
	}
	.section-heading > span {
		padding: 5px 8px;
		border-radius: 999px;
		background: var(--grayscale-100);
		color: var(--grayscale-600);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.section-heading p,
	.decision-complete p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
		margin: 0;
	}
	dl div {
		display: grid;
		gap: 4px;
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
	dd small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.evidence {
		display: grid;
		gap: 10px;
	}
	.evidence h2 {
		margin-bottom: 4px;
	}
	.evidence article {
		padding: 14px;
		border: 1px solid var(--grayscale-200);
		border-radius: 6px;
	}
	.evidence header {
		display: flex;
		justify-content: space-between;
	}
	.evidence p {
		margin: 10px 0;
		font-size: var(--font-size-body-sm);
	}
	pre {
		padding: 10px;
		overflow-x: auto;
		background: var(--grayscale-50);
		font-size: var(--font-size-caption);
		white-space: pre-wrap;
	}
	.evidence small {
		color: var(--muted);
	}
	.empty-evidence {
		margin: 0;
		padding: 24px;
		border: 1px dashed var(--grayscale-300);
		color: var(--muted);
		text-align: center;
	}
	.decision label {
		display: grid;
		gap: 6px;
	}
	textarea {
		min-height: 88px;
		padding: 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		resize: vertical;
	}
	.decision-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 10px;
	}
	.decision-complete {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}
	.decision-complete h2 {
		margin: 0;
	}
	button.reject {
		border-color: var(--danger);
		color: var(--danger);
	}
	button.approve {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	button:disabled {
		opacity: 0.55;
		cursor: wait;
	}
	.feedback {
		padding: 12px;
		background: var(--primary-100);
		color: var(--primary-700);
	}
	@media (max-width: 760px) {
		dl {
			grid-template-columns: 1fr;
		}
		.mapping-flow {
			grid-template-columns: 1fr;
		}
		.mapping-flow b {
			transform: rotate(90deg);
		}
	}
</style>
