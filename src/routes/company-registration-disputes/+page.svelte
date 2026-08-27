<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import {
		caseStatusLabel,
		decisionLabel,
		formatBusinessNumber,
		isDeletionProtected,
		reviewReasonLabel,
		type CompanyMergeCaseStatus,
		type CompanyRegistrationDisputeReviewReason
	} from '$lib/features/company-registration-disputes/domain/company-registration-dispute';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const reasonTone = (reason: CompanyRegistrationDisputeReviewReason) =>
		reason === 'APPEAL_SUBMITTED' ? 'danger' : 'warning';
	const statusTone = (status: CompanyMergeCaseStatus) =>
		status === 'CLEANUP_COMPLETED'
			? 'success'
			: status === 'VERIFICATION_CANCELLED'
				? 'danger'
				: status === 'CLEANUP_PENDING'
					? 'info'
					: 'warning';

	/** 상세 확인 뒤 현재 filter와 page로 돌아오도록 목록 주소를 이동 query에 보존한다. */
	function detailHref(caseId: string): string {
		const params = new SvelteURLSearchParams({ returnTo: data.listHref });
		return `${resolve(`/company-registration-disputes/${caseId}`)}?${params.toString()}`;
	}
</script>

<PageHeader
	eyebrow="서비스 운영 · 회사 심사"
	title="회사 등록 분쟁"
	description="같은 사업자번호에 연결된 인증 회사와 기존 회사의 이의제기·응답 지연 사건을 확인하고 판정합니다."
>
	{#snippet actions()}<button class="secondary" type="button" onclick={() => invalidateAll()}
			>새로고침</button
		>{/snippet}
</PageHeader>

<aside class="notice">
	<strong>운영자는 회사의 기준 상태만 판정합니다.</strong>
	<span>구성원별 직급·대표자·권한과 실제 합치기는 인증 회사 담당자가 검토합니다.</span>
</aside>

<form class="filters" method="GET">
	<label
		><span>처리 상태</span><select name="scope" value={data.query.scope}
			><option value="ACTION_REQUIRED">처리 필요</option><option value="COMPLETED">완료</option
			></select
		></label
	>
	<label
		><span>처리 사유</span><select name="reviewReason" value={data.query.reviewReason ?? ''}
			><option value="">전체 사유</option><option value="APPEAL_SUBMITTED">이의제기</option><option
				value="VERIFIED_COMPANY_RESPONSE_OVERDUE">응답 지연</option
			></select
		></label
	>
	<button type="submit">조회</button>
	<a href={resolve('/company-registration-disputes')}>초기화</a>
</form>

{#if data.loadError}
	<PageState
		title={data.loadError.title}
		description={data.loadError.description}
		actionLabel="다시 시도"
		onaction={() => invalidateAll()}
	/>
{:else if data.page}
	<section class="panel">
		<header>
			<div>
				<h2>{data.query.scope === 'ACTION_REQUIRED' ? '처리 대기열' : '완료된 판정'}</h2>
				<p>
					{data.query.scope === 'ACTION_REQUIRED'
						? '오래 기다린 사건부터 표시합니다.'
						: '최근 운영 판정부터 표시합니다.'}
				</p>
			</div>
			<span>{data.page.totalElements.toLocaleString('ko-KR')}건</span>
		</header>

		{#if data.page.items.length}
			<!-- detailHref가 SvelteKit resolve()와 현재 목록 query를 함께 조합한다. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<div class="table-region" role="region" aria-label="회사 등록 분쟁 목록">
				<table>
					<thead>
						<tr>
							<th>사건·사업자번호</th><th>인증 회사</th><th>기존 미인증 회사</th><th>사유·상태</th
							><th>삭제 보호</th><th
								>{data.query.scope === 'ACTION_REQUIRED' ? '대기 시작' : '판정 시각'}</th
							>
						</tr>
					</thead>
					<tbody>
						{#each data.page.items as item (item.caseId)}
							<tr>
								<td>
									<a class="case-link" href={detailHref(item.caseId)}>사건 #{item.caseId}</a>
									<small
										>{formatBusinessNumber(item.businessNumber)} · revision {item.revision}</small
									>
								</td>
								<td
									><strong>{item.verifiedCompany.name}</strong><small
										>인증 회사 #{item.verifiedCompany.id}</small
									></td
								>
								<td
									><strong>{item.sourceCompany.name}</strong><small
										>원본 회사 #{item.sourceCompany.id}</small
									></td
								>
								<td>
									<StatusBadge
										label={reviewReasonLabel[item.reviewReason]}
										tone={reasonTone(item.reviewReason)}
										compact
									/>
									<small>{caseStatusLabel[item.caseStatus]}</small>
									{#if item.latestDecision}<small>{decisionLabel[item.latestDecision]}</small>{/if}
								</td>
								<td>
									<StatusBadge
										label={isDeletionProtected(item.caseStatus) ? '보호 중' : '보호 종료'}
										tone={isDeletionProtected(item.caseStatus)
											? 'info'
											: statusTone(item.caseStatus)}
										compact
									/>
								</td>
								<td>{formatDateTime(item.actionRequiredAt ?? item.decidedAt)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<PageState
				title="조건에 맞는 등록 분쟁이 없습니다."
				description="다른 처리 상태나 사유를 선택해보세요."
			/>
		{/if}

		<Pagination
			page={data.page.page}
			totalPages={data.page.totalPages}
			totalElements={data.page.totalElements}
			pageSize={data.page.size}
		/>
	</section>
{/if}

<style>
	.secondary,
	.filters button,
	.filters a {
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
	.notice {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-top: 24px;
		padding: 13px 15px;
		border: 1px solid var(--primary-300);
		border-radius: 8px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.filters {
		display: flex;
		align-items: end;
		gap: 8px;
		margin: 16px 0 12px;
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.filters label {
		display: grid;
		gap: 6px;
	}
	.filters label span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.filters select {
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
	}
	.filters button {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.panel {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.panel > header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p,
	header > span {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 1120px;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 13px 14px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: middle;
		font-size: var(--font-size-body-sm);
	}
	th {
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	td strong,
	td small {
		display: block;
	}
	td small {
		margin-top: 5px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.case-link {
		color: var(--primary-700);
		font-weight: var(--font-weight-semibold);
	}
	@media (max-width: 760px) {
		.notice,
		.filters {
			align-items: stretch;
			flex-direction: column;
		}
	}
</style>
