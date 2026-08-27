<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import {
		businessIdentityStatusLabel,
		caseStatusLabel,
		cleanupStateLabel,
		companyVerificationStatusLabel,
		formatBusinessNumber,
		isDeletionProtected,
		reviewReasonLabel
	} from '$lib/features/company-registration-disputes/domain/company-registration-dispute';
	import CompanyRegistrationDisputeDecisionPanel from '$lib/features/company-registration-disputes/ui/CompanyRegistrationDisputeDecisionPanel.svelte';
	import CompanyRegistrationDisputeEvidence from '$lib/features/company-registration-disputes/ui/CompanyRegistrationDisputeEvidence.svelte';
	import CompanyRegistrationDisputeTimeline from '$lib/features/company-registration-disputes/ui/CompanyRegistrationDisputeTimeline.svelte';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#if data.loadError}
	<PageHeader
		eyebrow="서비스 운영 · 회사 심사"
		title="회사 등록 분쟁"
		description="사건 상세를 확인합니다."
	/>
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.detail}
	{@const detail = data.detail}
	<PageHeader
		eyebrow={`회사 등록 분쟁 · 사건 #${detail.case.caseId}`}
		title={formatBusinessNumber(detail.case.businessNumber)}
		description="인증 회사와 기존 미인증 회사의 근거와 처리 흐름을 비교한 뒤 운영 판정을 기록합니다."
	>
		<!-- Backend load에서 같은 origin의 등록 분쟁 목록으로 검증한 복귀 주소다. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		{#snippet actions()}<a class="secondary" href={data.listHref}>목록으로</a><button
				class="secondary"
				type="button"
				onclick={() => invalidateAll()}>새로고침</button
			>{/snippet}
	</PageHeader>

	<section class="summary">
		<div>
			<span>처리 사유</span><strong
				>{detail.case.currentReviewReason
					? reviewReasonLabel[detail.case.currentReviewReason]
					: '처리 완료'}</strong
			>
		</div>
		<div><span>사건 상태</span><strong>{caseStatusLabel[detail.case.status]}</strong></div>
		<div>
			<span>삭제 보호</span><StatusBadge
				label={isDeletionProtected(detail.case.status) ? '보호 중' : '보호 종료'}
				tone={isDeletionProtected(detail.case.status) ? 'info' : 'neutral'}
				compact
			/>
		</div>
		<div><span>현재 revision</span><strong>{detail.case.revision}</strong></div>
		<div><span>판정 기한</span><strong>{formatDateTime(detail.case.decisionDueAt)}</strong></div>
	</section>

	<div class="columns">
		<section class="company verified">
			<header>
				<div>
					<span>현재 인증 회사</span>
					<h2>{detail.companies.verified.name}</h2>
				</div>
				<StatusBadge
					label={companyVerificationStatusLabel[detail.companies.verified.verificationStatus] ??
						detail.companies.verified.verificationStatus}
					tone="success"
					compact
				/>
			</header>
			<dl>
				<div>
					<dt>회사 ID</dt>
					<dd>#{detail.companies.verified.id}</dd>
				</div>
				<div>
					<dt>인증 시각</dt>
					<dd>{formatDateTime(detail.businessIdentity.verifiedAt)}</dd>
				</div>
				<div>
					<dt>삭제 시각</dt>
					<dd>{formatDateTime(detail.companies.verified.deletedAt)}</dd>
				</div>
			</dl>
		</section>
		<section class="company source">
			<header>
				<div>
					<span>기존 미인증 회사</span>
					<h2>{detail.companies.source.name}</h2>
				</div>
				<StatusBadge
					label={companyVerificationStatusLabel[detail.companies.source.verificationStatus] ??
						detail.companies.source.verificationStatus}
					tone="warning"
					compact
				/>
			</header>
			<dl>
				<div>
					<dt>회사 ID</dt>
					<dd>#{detail.companies.source.id}</dd>
				</div>
				<div>
					<dt>사업자 기준 상태</dt>
					<dd>
						{businessIdentityStatusLabel[detail.businessIdentity.status] ??
							detail.businessIdentity.status}
					</dd>
				</div>
				<div>
					<dt>삭제 시각</dt>
					<dd>{formatDateTime(detail.companies.source.deletedAt)}</dd>
				</div>
			</dl>
		</section>
	</div>

	<div class="content-grid">
		<div class="main-column">
			<CompanyRegistrationDisputeEvidence {detail} />
			<CompanyRegistrationDisputeTimeline {detail} />
		</div>
		<aside class="side-column">
			<CompanyRegistrationDisputeDecisionPanel {detail} />
			<section class="cleanup">
				<h2>후속 정리 상태</h2>
				{#if detail.cleanup}<dl>
						<div>
							<dt>상태</dt>
							<dd>{cleanupStateLabel[detail.cleanup.state] ?? detail.cleanup.state}</dd>
						</div>
						<div>
							<dt>시도 횟수</dt>
							<dd>{detail.cleanup.attemptCount}회</dd>
						</div>
						<div>
							<dt>다음 시도</dt>
							<dd>{formatDateTime(detail.cleanup.nextAttemptAt)}</dd>
						</div>
						<div>
							<dt>완료</dt>
							<dd>{formatDateTime(detail.cleanup.completedAt)}</dd>
						</div>
					</dl>{:else}<p>예약된 원본 회사 정리 작업이 없습니다.</p>{/if}
			</section>
		</aside>
	</div>
{/if}

<style>
	.secondary {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.summary {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		margin-top: 24px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--border);
		gap: 1px;
	}
	.summary > div {
		min-width: 0;
		padding: 13px 14px;
		background: white;
	}
	.summary span,
	.company header span {
		display: block;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.summary strong {
		display: block;
		margin-top: 5px;
		overflow-wrap: anywhere;
		font-size: var(--font-size-body-sm);
	}
	.columns {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-top: 12px;
	}
	.company,
	.cleanup {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
	}
	.company.verified {
		border-top: 3px solid var(--success);
	}
	.company.source {
		border-top: 3px solid var(--warning);
	}
	.company header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}
	.company h2,
	.cleanup h2 {
		margin: 4px 0 0;
		font-size: var(--font-size-body);
	}
	.company dl,
	.cleanup dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		margin: 16px 0 0;
	}
	.company dt,
	.cleanup dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.company dd,
	.cleanup dd {
		margin: 5px 0 0;
		overflow-wrap: anywhere;
		font-size: var(--font-size-body-sm);
	}
	.content-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(330px, 0.8fr);
		gap: 12px;
		margin-top: 12px;
		align-items: start;
	}
	.main-column,
	.side-column {
		display: grid;
		gap: 12px;
	}
	.cleanup dl {
		grid-template-columns: 1fr 1fr;
	}
	.cleanup p {
		margin: 12px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	@media (max-width: 1100px) {
		.summary {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.content-grid {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 760px) {
		.summary,
		.columns {
			grid-template-columns: 1fr;
		}
		.company dl {
			grid-template-columns: 1fr;
		}
	}
</style>
