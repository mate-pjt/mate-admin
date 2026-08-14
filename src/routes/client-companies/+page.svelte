<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		clientCompanyStatusLabel,
		type ClientCompanyStatus
	} from '$lib/features/client-companies/domain/client-company';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const statusTone = (status: ClientCompanyStatus) =>
		status === 'ACTIVE' ? 'success' : status === 'PENDING_REVIEW' ? 'warning' : 'danger';
</script>

<PageHeader
	eyebrow="서비스 운영"
	title="시공회사"
	description="Mate를 사용하는 시공회사의 기본정보, 이용 상태와 관심 공고를 확인합니다."
/>

<aside class="notice">
	<strong>시공회사와 분석업체를 분리했습니다.</strong>
	<span>이 화면에서는 발주 공고를 탐색하고 실제 입찰에 참여하는 CLIENT 회사를 관리합니다.</span>
</aside>

<section class="summary" aria-label="시공회사 요약">
	<div><span>전체 회사</span><strong>{data.summary.total}</strong><small>샘플 데이터</small></div>
	<div><span>이용 중</span><strong>{data.summary.active}</strong><small>정상 이용</small></div>
	<div><span>가입 심사</span><strong>{data.summary.review}</strong><small>확인 필요</small></div>
</section>

<form class="filters" method="GET">
	<label
		><span>이용 상태</span><select name="status" value={data.query.status}
			><option value="">전체 상태</option
			>{#each Object.entries(clientCompanyStatusLabel) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	>
	<label
		><span>관심 지역</span><select name="region" value={data.query.region}
			><option value="">전국</option><option>서울</option><option>경기</option><option>인천</option
			><option>충청</option><option>부산</option></select
		></label
	>
	<label class="grow"
		><span>검색</span><input
			name="keyword"
			value={data.query.keyword}
			placeholder="회사명, 사업자번호, 대표자, 면허"
		/></label
	>
	<button type="submit">조회</button><a href={resolve('/client-companies')}>초기화</a>
</form>

<section class="panel">
	<header>
		<div>
			<h2>시공회사 목록</h2>
			<p>회사 기본정보와 관심 공고 수를 확인합니다.</p>
		</div>
		<span>{data.pagination.totalElements}개 회사</span>
	</header>
	{#if data.companies.length}
		<div class="table-region" role="region" aria-label="시공회사 목록">
			<table>
				<thead
					><tr
						><th>회사</th><th>상태</th><th>보유 업종·면허</th><th>관심 조건</th><th>공고 관심</th
						><th>최근 활동</th></tr
					></thead
				>
				<tbody
					>{#each data.companies as company (company.id)}
						<tr>
							<td
								><a class="company" href={resolve(`/client-companies/${company.id}`)}
									><span class="logo" aria-hidden="true"
										>{company.name.replace('(주)', '').slice(0, 1)}</span
									><span
										><strong>{company.name}</strong><small
											>{company.id} · {company.representativeName}</small
										></span
									></a
								></td
							>
							<td
								><StatusBadge
									label={clientCompanyStatusLabel[company.status]}
									tone={statusTone(company.status)}
									compact
								/></td
							>
							<td
								><strong>{company.industries.join(' · ')}</strong><small
									>{company.licenses.join(', ')}</small
								></td
							>
							<td
								><strong>{company.preferredRegions.join(' · ')}</strong><small
									>{company.keywords.join(', ')}</small
								></td
							>
							<td
								><strong
									>관심 {company.noticeActivities.filter((activity) => activity.stage === 'SAVED')
										.length}건</strong
								><small
									>최근 조회 {company.noticeActivities.filter(
										(activity) => activity.stage === 'VIEWED'
									).length}건</small
								></td
							>
							<td>{formatDateTime(company.lastActiveAt)}</td>
						</tr>
					{/each}</tbody
				>
			</table>
		</div>
	{:else}<PageState
			title="조건에 맞는 시공회사가 없습니다."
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
		grid-template-columns: repeat(3, 1fr);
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
		min-width: 980px;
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
	tbody tr:last-child td {
		border-bottom: 0;
	}
	td > strong,
	td > small {
		display: block;
	}
	td > small {
		margin-top: 5px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.company {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 190px;
	}
	.company .logo {
		display: grid;
		width: 34px;
		height: 34px;
		flex: 0 0 auto;
		place-items: center;
		border-radius: 50%;
		background: var(--primary-100);
		color: var(--primary-700);
		font-weight: 700;
	}
	.company small {
		display: block;
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	@media (max-width: 760px) {
		.notice {
			flex-direction: column;
		}
		.summary {
			grid-template-columns: 1fr 1fr;
		}
		.filters label,
		.filters .grow {
			width: 100%;
			min-width: 0;
		}
		.filters button,
		.filters a {
			flex: 1;
		}
	}
</style>
