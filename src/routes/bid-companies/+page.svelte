<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		bidCompanyServiceTypeLabel,
		bidCompanyStatusLabel,
		bidCompanyVerificationLabel,
		type BidCompanyStatus,
		type BidCompanyVerification
	} from '$lib/features/bid-companies/domain/bid-company';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const statusTone = (status: BidCompanyStatus) =>
		status === 'ACTIVE'
			? 'success'
			: status === 'PENDING_REVIEW'
				? 'warning'
				: status === 'SUSPENDED'
					? 'danger'
					: 'neutral';
	const verificationTone = (status: BidCompanyVerification) =>
		status === 'VERIFIED'
			? 'success'
			: status === 'EXPIRED'
				? 'danger'
				: status === 'IN_REVIEW'
					? 'warning'
					: 'neutral';
</script>

<PageHeader
	eyebrow="서비스 운영"
	title="입찰 분석업체"
	description="메이트 찾기에 노출되는 입찰 분석업체의 가입 심사, 인증, 서비스 정보와 운영 상태를 관리합니다."
/>

<aside class="notice">
	<strong>Figma 기획 기반 샘플</strong>
	<span>수수료·전문 공종·관리 지역·최근 낙찰 정보를 관리자 운영 항목과 결합했습니다.</span>
</aside>

<section class="summary" aria-label="입찰 분석업체 요약">
	<div><span>운영 중</span><strong>2,416</strong><small>프로필 노출 2,381</small></div>
	<div><span>가입 심사</span><strong>24</strong><small>오늘 접수 7</small></div>
	<div><span>서류 만료·검토</span><strong>19</strong><small>만료 6 · 검토 13</small></div>
	<div><span>신고 확인</span><strong>7</strong><small>심각 1건 포함</small></div>
</section>

<form class="filters" method="GET">
	<label
		><span>운영 상태</span><select name="status" value={data.query.status}
			><option value="">전체 상태</option
			>{#each Object.entries(bidCompanyStatusLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	>
	<label
		><span>인증 상태</span><select name="verification" value={data.query.verification}
			><option value="">전체 인증</option
			>{#each Object.entries(bidCompanyVerificationLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	>
	<label
		><span>서비스</span><select name="serviceType" value={data.query.serviceType}
			><option value="">종합·전문 전체</option
			>{#each Object.entries(bidCompanyServiceTypeLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	>
	<label
		><span>관리 지역</span><select name="region" value={data.query.region}
			><option value="">전국</option><option value="서울">서울</option><option value="경기"
				>경기</option
			><option value="대전">대전</option><option value="충청">충청</option></select
		></label
	>
	<label class="grow"
		><span>검색</span><input
			name="keyword"
			value={data.query.keyword}
			placeholder="업체명, 사업자번호, 대표자, 공종"
		/></label
	>
	<button type="submit">조회</button><a href={resolve('/bid-companies')}>초기화</a>
</form>

<section class="panel">
	<header>
		<div>
			<h2>업체 목록</h2>
			<p>서비스 노출 정보와 관리자 확인 항목을 함께 표시합니다.</p>
		</div>
		<span>{data.pagination.totalElements}개 업체</span>
	</header>
	{#if data.companies.length}
		<div class="table-region" role="region" aria-label="입찰 분석업체 목록">
			<table>
				<thead
					><tr
						><th>업체</th><th>운영·인증</th><th>서비스·전문 공종</th><th>관리 지역</th><th
							>평균 수수료</th
						><th>최근 실적</th><th>계약·신고</th><th>마지막 갱신</th></tr
					></thead
				><tbody>
					{#each data.companies as company (company.id)}<tr
							><td
								><a class="company" href={resolve(`/bid-companies/${company.id}`)}
									><span class="logo" aria-hidden="true">{company.name.slice(0, 1)}</span><span
										><strong>{company.name}</strong><small
											>{company.id} · {company.representativeName}</small
										></span
									></a
								></td
							><td
								><StatusBadge
									label={bidCompanyStatusLabel[company.status]}
									tone={statusTone(company.status)}
									compact
								/><small
									><StatusBadge
										label={bidCompanyVerificationLabel[company.verification]}
										tone={verificationTone(company.verification)}
										compact
									/></small
								><small>{company.profileVisible ? '서비스 노출' : '서비스 미노출'}</small></td
							><td
								><strong
									>{company.serviceTypes
										.map((type) => bidCompanyServiceTypeLabel[type])
										.join(' · ')}</strong
								><small>{company.specialties.join(', ')}</small></td
							><td>{company.managedRegions.join(' · ')}</td><td
								><strong>{company.averageFeeRate}%</strong><small
									>{company.feeIncludesTax ? '세금 포함' : '세금 별도'}</small
								></td
							><td
								><strong>낙찰 {company.recentWinCount}건</strong><small
									>분석 {company.recentAnalysisCount}건 · 응답률 {company.responseRate}%</small
								></td
							><td
								><strong>계약 {company.activeContractCount}건</strong><small
									class:danger={company.reportCount > 0}>신고 {company.reportCount}건</small
								></td
							><td>{formatDateTime(company.updatedAt)}</td></tr
						>{/each}
				</tbody>
			</table>
		</div>
	{:else}<PageState
			title="조건에 맞는 입찰 분석업체가 없습니다."
			description="필터를 초기화하거나 다른 조건을 선택하세요."
		/>{/if}
	<Pagination
		page={data.pagination.page}
		totalPages={data.pagination.totalPages}
		totalElements={data.pagination.totalElements}
		pageSize={data.pagination.size}
	/>
</section>

<style>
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
	.summary {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 10px;
		margin: 16px 0;
	}
	.summary div {
		display: grid;
		gap: 5px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.summary span,
	.summary small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.summary strong {
		font-size: var(--font-size-heading-7);
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 8px;
		margin-bottom: 12px;
		padding: 14px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.filters label {
		display: grid;
		gap: 6px;
	}
	.filters label > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: 600;
	}
	.filters .grow {
		flex: 1;
		min-width: 260px;
	}
	.filters input,
	.filters select {
		width: 100%;
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
	}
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
		font-weight: 600;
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
	header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	header > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		min-width: 1350px;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 12px 14px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		font-size: var(--font-size-body-sm);
		vertical-align: middle;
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
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.company {
		display: flex;
		align-items: center;
		gap: 10px;
		color: var(--primary-700);
	}
	.company .logo {
		display: grid;
		width: 38px;
		height: 38px;
		flex: 0 0 auto;
		place-items: center;
		border-radius: 50%;
		background: var(--primary-100);
		font-weight: 700;
	}
	.danger {
		color: var(--danger) !important;
		font-weight: 600;
	}
	@media (max-width: 900px) {
		.summary {
			grid-template-columns: repeat(2, 1fr);
		}
		.notice {
			flex-direction: column;
		}
	}
	@media (max-width: 620px) {
		.summary {
			grid-template-columns: 1fr;
		}
		.filters {
			align-items: stretch;
			flex-direction: column;
		}
		.filters .grow {
			min-width: 0;
		}
	}
</style>
