<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import {
		matchReasonLabel,
		reviewStatusLabel
	} from '$lib/features/license-mappings/domain/license-mapping';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let feedback = $state<string | null>(null);
	let selected = $state('');
	$effect(() => {
		if (!selected) selected = data.candidate.candidates[0]?.code ?? '';
	});
	const planned = (action: string) =>
		(feedback = `${action} 명령 화면은 준비되었습니다. Backend API 연결 후 실제 반영됩니다.`);
</script>

<PageHeader
	eyebrow={data.candidate.id}
	title={data.candidate.rawName}
	description="원문 표현, 표준 업종 후보와 참가 자격 연결 구조를 검토합니다."
	>{#snippet actions()}<a class="button" href={resolve('/license-mappings?status=NEEDS_REVIEW')}
			>목록으로</a
		>{/snippet}</PageHeader
>
{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}
<div class="status">
	<div>
		<span>검토 상태</span><strong
			>{matchReasonLabel[data.candidate.reason]} · {data.candidate.occurrenceCount}개 공고 영향</strong
		>
	</div>
	<StatusBadge
		label={reviewStatusLabel[data.candidate.status]}
		tone={data.candidate.status === 'NEEDS_REVIEW' ? 'warning' : 'success'}
	/>
</div>
<div class="grid">
	<section>
		<h2>원문 근거</h2>
		<blockquote>{data.candidate.sourceText}</blockquote>
		<dl>
			<div>
				<dt>대표 공고</dt>
				<dd>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={`${resolve('/bid-notices')}?keyword=${data.candidate.sourceNoticeNo}&mock=true`}
						>{data.candidate.sourceNoticeNo}</a
					>
				</dd>
			</div>
			<div>
				<dt>조건 연결</dt>
				<dd><span class="operator">{data.candidate.groupOperator}</span> 그룹</dd>
			</div>
			<div>
				<dt>최초 발견</dt>
				<dd>{formatDateTime(data.candidate.firstSeenAt)}</dd>
			</div>
			<div>
				<dt>최근 발견</dt>
				<dd>{formatDateTime(data.candidate.lastSeenAt)}</dd>
			</div>
		</dl>
	</section>
	<section>
		<h2>표준 업종 후보</h2>
		{#if data.candidate.candidates.length}<div class="candidates">
				{#each data.candidate.candidates as candidate (candidate.code)}<label
						class:selected={selected === candidate.code}
						><input type="radio" bind:group={selected} value={candidate.code} /><span
							><strong>{candidate.name}</strong><small
								>{candidate.code} · 신뢰도 {Math.round(candidate.score * 100)}%</small
							><em>{candidate.evidence}</em></span
						></label
					>{/each}
			</div>{:else}<p class="empty">
				추천할 표준 업종 후보가 없습니다. 직접 검색 API가 필요합니다.
			</p>{/if}
	</section>
</div>
<section class="decision">
	<div>
		<h2>검토 결정</h2>
		<p>변경 사유와 선택한 후보를 감사 기록에 함께 남깁니다.</p>
	</div>
	<textarea rows="3" placeholder="판단 근거 또는 제외 사유"></textarea>
	<div class="actions">
		<button type="button" onclick={() => planned('검토 제외')}>매핑 제외</button><button
			type="button"
			onclick={() => planned('새 후보 등록')}>새 후보 등록</button
		><button class="primary" type="button" disabled={!selected} onclick={() => planned('매핑 승인')}
			>선택 후보 승인</button
		>
	</div>
</section>

<style>
	.button,
	.actions button {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: 600;
	}
	.feedback {
		margin-top: 20px;
		padding: 12px 14px;
		border-radius: 6px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.status {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 24px 0 12px;
		padding: 15px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.status span,
	.status strong {
		display: block;
	}
	.status span {
		margin-bottom: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.grid section,
	.decision {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	h2 {
		margin: 0 0 14px;
		font-size: var(--font-size-body);
	}
	blockquote {
		margin: 0;
		padding: 14px;
		border-left: 3px solid var(--primary);
		background: var(--grayscale-50);
		font-size: var(--font-size-body-sm);
		line-height: 1.65;
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin: 16px 0 0;
	}
	dl div {
		display: grid;
		gap: 4px;
	}
	dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dd {
		margin: 0;
		font-size: var(--font-size-body-sm);
	}
	dd a {
		color: var(--primary-700);
		font-weight: 600;
	}
	.operator {
		padding: 3px 6px;
		border-radius: 4px;
		background: var(--grayscale-100);
		font-size: var(--font-size-caption);
		font-weight: 700;
	}
	.candidates {
		display: grid;
		gap: 8px;
	}
	.candidates label {
		display: flex;
		gap: 10px;
		padding: 12px;
		border: 1px solid var(--border);
		border-radius: 7px;
		cursor: pointer;
	}
	.candidates label.selected {
		border-color: var(--primary);
		background: var(--primary-100);
	}
	.candidates span,
	.candidates strong,
	.candidates small,
	.candidates em {
		display: block;
	}
	.candidates small,
	.candidates em {
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-style: normal;
	}
	.decision {
		margin-top: 12px;
	}
	.decision p {
		margin: -8px 0 14px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	textarea {
		width: 100%;
		padding: 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		resize: vertical;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 10px;
	}
	.actions .primary {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.actions button:disabled {
		opacity: 0.45;
	}
	@media (max-width: 850px) {
		.grid {
			grid-template-columns: 1fr;
		}
		dl {
			grid-template-columns: 1fr;
		}
		.actions {
			align-items: stretch;
			flex-direction: column;
		}
	}
</style>
