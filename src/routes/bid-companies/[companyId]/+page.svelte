<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		bidCompanyServiceTypeLabel,
		bidCompanyStatusLabel,
		bidCompanyVerificationLabel
	} from '$lib/features/bid-companies/domain/bid-company';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type CompanyTab = 'overview' | 'documents' | 'operations';
	const resolveCompanyTab = (value: string | null): CompanyTab =>
		value === 'documents' || value === 'operations' ? value : 'overview';
	const companyTab = $derived(resolveCompanyTab(page.url.searchParams.get('tab')));
	const tabHref = (tab: CompanyTab) => {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.set('tab', tab);
		return `?${params.toString()}`;
	};
	let feedback = $state<string | null>(null);
	const documentLabel = {
		BUSINESS_REGISTRATION: '사업자등록증',
		PERFORMANCE_CERTIFICATE: '실적 증명',
		CORPORATE_REGISTRY: '법인 등기',
		BANK_ACCOUNT: '정산 계좌'
	};
	const documentStatusLabel = {
		VERIFIED: '확인 완료',
		IN_REVIEW: '검토 중',
		REJECTED: '반려',
		EXPIRED: '만료'
	};
	const documentTone = (status: string) =>
		status === 'VERIFIED'
			? 'success'
			: status === 'EXPIRED' || status === 'REJECTED'
				? 'danger'
				: 'warning';
	const planned = (action: string) =>
		(feedback = `${action} 명령 화면은 준비되었습니다. Backend API 연결 후 감사 기록과 함께 반영됩니다.`);
	const maskBusinessNumber = (value: string) =>
		`${value.slice(0, 3)}-${value.slice(3, 5)}-${value.slice(5)}`;
	const contracts = [
		{
			client: '(주)파인엠이에스',
			service: '금속창호 공고 분석',
			status: '진행 중',
			endsAt: '2026-12-31',
			analyses: 18
		},
		{
			client: '대성건설',
			service: '토목 공고 분석',
			status: '갱신 예정',
			endsAt: '2026-09-04',
			analyses: 31
		},
		{
			client: '한빛산업',
			service: '건축 공고 분석',
			status: '진행 중',
			endsAt: '2027-02-14',
			analyses: 12
		}
	];
</script>

<PageHeader
	eyebrow={data.company.id}
	title={data.company.name}
	description="입찰 분석업체의 서비스 프로필, 인증 서류, 실적과 고객 운영 현황을 확인합니다."
>
	{#snippet actions()}<a class="button" href={resolve('/bid-companies')}>목록으로</a><button
			type="button"
			onclick={() => planned(data.company.profileVisible ? '프로필 노출 중지' : '프로필 노출')}
			>{data.company.profileVisible ? '노출 중지' : '노출 시작'}</button
		><button class="danger-button" type="button" onclick={() => planned('업체 이용 정지')}
			>이용 정지</button
		>{/snippet}
</PageHeader>

{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}

<section class="hero">
	<div class="identity">
		<span class="logo" aria-hidden="true">{data.company.name.slice(0, 1)}</span>
		<div>
			<div class="badges">
				<StatusBadge
					label={bidCompanyStatusLabel[data.company.status]}
					tone={data.company.status === 'ACTIVE'
						? 'success'
						: data.company.status === 'SUSPENDED'
							? 'danger'
							: 'warning'}
				/><StatusBadge
					label={bidCompanyVerificationLabel[data.company.verification]}
					tone={data.company.verification === 'VERIFIED'
						? 'success'
						: data.company.verification === 'EXPIRED'
							? 'danger'
							: 'warning'}
				/>
			</div>
			<strong
				>{data.company.serviceTypes.map((type) => bidCompanyServiceTypeLabel[type]).join(' · ')} 입찰
				분석</strong
			><small
				>{data.company.specialties.join(' · ')} · {data.company.managedRegions.join(' · ')}</small
			>
		</div>
	</div>
	<div class="exposure">
		<span>서비스 프로필</span><strong>{data.company.profileVisible ? '노출 중' : '미노출'}</strong
		><small
			>추천 대상 {data.company.status === 'ACTIVE' &&
			data.company.verification === 'VERIFIED' &&
			data.company.profileVisible
				? '포함'
				: '제외'}</small
		>
	</div>
</section>

<nav class="detail-tabs" aria-label="분석업체 상세 메뉴">
	<!-- Query-only links keep the current company path. -->
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a class:active={companyTab === 'overview'} href={tabHref('overview')}>업체 개요</a>
	<a class:active={companyTab === 'documents'} href={tabHref('documents')}
		>인증 서류 <span>{data.company.documents.length}</span></a
	>
	<a class:active={companyTab === 'operations'} href={tabHref('operations')}>계약·운영</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
</nav>

{#if companyTab === 'overview'}
	<section class="metrics" aria-label="업체 운영 지표">
		<div>
			<span>평균 수수료</span><strong>{data.company.averageFeeRate}%</strong><small
				>{data.company.feeIncludesTax ? '세금 포함' : '세금 별도'}</small
			>
		</div>
		<div>
			<span>최근 6개월 낙찰</span><strong>{data.company.recentWinCount}건</strong><small
				>분석 {data.company.recentAnalysisCount}건</small
			>
		</div>
		<div>
			<span>진행 계약</span><strong>{data.company.activeContractCount}건</strong><small
				>응답률 {data.company.responseRate}%</small
			>
		</div>
		<div>
			<span>평균 첫 응답</span><strong>{data.company.averageResponseMinutes || '—'}분</strong><small
				>최근 30일</small
			>
		</div>
		<div>
			<span>미해결 신고</span><strong class:danger-text={data.company.reportCount > 0}
				>{data.company.reportCount}건</strong
			><small>분쟁·신고 확인</small>
		</div>
	</section>

	<div class="grid">
		<section>
			<div class="section-heading">
				<div>
					<h2>사업자·담당자 정보</h2>
					<p>관리자만 확인할 수 있는 가입 정보입니다.</p>
				</div>
			</div>
			<dl>
				<div>
					<dt>사업자등록번호</dt>
					<dd>{maskBusinessNumber(data.company.businessNumber)}</dd>
				</div>
				<div>
					<dt>대표자</dt>
					<dd>{data.company.representativeName}</dd>
				</div>
				<div>
					<dt>설립 연도</dt>
					<dd>{data.company.establishedYear}년</dd>
				</div>
				<div>
					<dt>기업 규모</dt>
					<dd>{data.company.employeeScale}</dd>
				</div>
				<div>
					<dt>주소</dt>
					<dd>{data.company.address}</dd>
				</div>
				<div>
					<dt>웹사이트</dt>
					<dd>{data.company.website ?? '—'}</dd>
				</div>
				<div>
					<dt>운영 담당자</dt>
					<dd>{data.company.contact.name}</dd>
				</div>
				<div>
					<dt>연락처</dt>
					<dd>{data.company.contact.phone} · {data.company.contact.email}</dd>
				</div>
			</dl>
		</section>
		<section>
			<div class="section-heading">
				<div>
					<h2>서비스 프로필</h2>
					<p>Figma 메이트 찾기에 노출되는 기준 정보입니다.</p>
				</div>
				<button type="button" onclick={() => planned('서비스 프로필 편집')}>편집</button>
			</div>
			<dl>
				<div>
					<dt>분석 구분</dt>
					<dd>
						{data.company.serviceTypes.map((type) => bidCompanyServiceTypeLabel[type]).join(', ')}
					</dd>
				</div>
				<div>
					<dt>전문 공종</dt>
					<dd>{data.company.specialties.join(', ')}</dd>
				</div>
				<div>
					<dt>관리 지역</dt>
					<dd>{data.company.managedRegions.join(', ')}</dd>
				</div>
				<div>
					<dt>분석 가능 금액</dt>
					<dd>5천만원 – 100억원</dd>
				</div>
				<div>
					<dt>평균 수수료</dt>
					<dd>
						{data.company.averageFeeRate}% · {data.company.feeIncludesTax
							? '세금 포함'
							: '세금 별도'}
					</dd>
				</div>
				<div>
					<dt>추천 정렬</dt>
					<dd>실적·응답률 반영</dd>
				</div>
			</dl>
			<div class="preview">
				<strong>사용자 화면 미리보기</strong>
				<p>
					{data.company.name} · 최근 6개월 낙찰 {data.company.recentWinCount}건 · {data.company.managedRegions.join(
						'·'
					)} · {data.company.employeeScale}
				</p>
			</div>
		</section>
	</div>
{:else if companyTab === 'documents'}
	<section class="documents">
		<div class="section-heading">
			<div>
				<h2>인증 서류</h2>
				<p>가입 승인과 프로필 인증에 사용하는 제출 문서입니다.</p>
			</div>
			<span>{data.company.documents.length}개</span>
		</div>
		<div class="document-list">
			{#each data.company.documents as document (document.id)}<article>
					<div>
						<small>{documentLabel[document.type]}</small><strong>{document.name}</strong><span
							>{formatDateTime(document.registeredAt)} 등록{document.expiresAt
								? ` · ${formatDateTime(document.expiresAt)} 만료`
								: ''}</span
						>
					</div>
					<StatusBadge
						label={documentStatusLabel[document.status]}
						tone={documentTone(document.status)}
						compact
					/><button type="button" onclick={() => planned(`${document.name} 검토`)}>검토</button>
				</article>{/each}
		</div>
	</section>
{:else}
	<div class="lower grid">
		<section>
			<div class="section-heading">
				<div>
					<h2>최근 고객 계약</h2>
					<p>시공업체와 체결한 분석 서비스 계약 일부입니다.</p>
				</div>
				<span>전체 {data.company.activeContractCount}건</span>
			</div>
			<div class="contract-list">
				{#each contracts as contract (`${contract.client}-${contract.service}`)}<article>
						<div>
							<strong>{contract.client}</strong><small
								>{contract.service} · 분석 {contract.analyses}건</small
							>
						</div>
						<div>
							<StatusBadge
								label={contract.status}
								tone={contract.status === '갱신 예정' ? 'warning' : 'success'}
								compact
							/><small>{contract.endsAt} 종료</small>
						</div>
					</article>{/each}
			</div>
		</section>
		<section>
			<div class="section-heading">
				<div>
					<h2>신고·운영 확인</h2>
					<p>사용자 신고와 운영 품질 신호입니다.</p>
				</div>
			</div>
			{#if data.company.reportCount > 0}<div class="alert">
					<StatusBadge label={`${data.company.reportCount}건 확인 필요`} tone="danger" />
					<p>연락 지연, 서비스 설명 불일치 또는 계약 관련 신고가 있습니다.</p>
					<button type="button" onclick={() => planned('신고 처리')}>신고 내역 확인</button>
				</div>{:else}<div class="empty">
					<strong>확인할 신고가 없습니다.</strong><span>최근 90일 운영 품질 이상 없음</span>
				</div>{/if}
			<div class="quality">
				<span>응답률 <strong>{data.company.responseRate}%</strong></span><span
					>평균 응답 <strong>{data.company.averageResponseMinutes || '—'}분</strong></span
				><span>프로필 완성도 <strong>96%</strong></span>
			</div>
		</section>
	</div>

	<section class="history">
		<div class="section-heading">
			<div>
				<h2>최근 변경·감사 이력</h2>
				<p>가입 심사, 프로필 변경과 운영 명령을 추적합니다.</p>
			</div>
		</div>
		<div class="timeline">
			<article>
				<span></span>
				<div>
					<strong>서비스 프로필 정보 갱신</strong><small
						>{formatDateTime(data.company.updatedAt)} · 업체 담당자</small
					>
					<p>전문 공종 및 관리 지역 정보를 변경했습니다.</p>
				</div>
			</article>
			<article>
				<span></span>
				<div>
					<strong>인증 서류 검토</strong><small
						>{formatDateTime(data.company.joinedAt)} · 운영 관리자</small
					>
					<p>사업자등록증과 실적 증명을 확인했습니다.</p>
				</div>
			</article>
			<article>
				<span></span>
				<div>
					<strong>업체 가입</strong><small>{formatDateTime(data.company.joinedAt)} · system</small>
					<p>ANALYST 유형 회사 프로필을 생성했습니다.</p>
				</div>
			</article>
		</div>
	</section>
{/if}

<style>
	.detail-tabs {
		display: flex;
		gap: 4px;
		margin: 12px 0;
		padding: 5px;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
	}
	.detail-tabs a {
		display: flex;
		min-height: 38px;
		align-items: center;
		gap: 7px;
		padding: 0 14px;
		border-radius: 6px;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		font-weight: 600;
		white-space: nowrap;
	}
	.detail-tabs a.active {
		background: var(--primary-100);
		color: var(--primary-800);
	}
	.detail-tabs span {
		display: grid;
		min-width: 20px;
		height: 20px;
		place-items: center;
		border-radius: 999px;
		background: white;
		font-size: var(--font-size-caption);
	}
	.button,
	button {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		justify-content: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-size: var(--font-size-body-sm);
		font-weight: 600;
		cursor: pointer;
	}
	.danger-button {
		border-color: color-mix(in srgb, var(--danger) 45%, white);
		color: var(--danger);
	}
	.feedback {
		margin-top: 20px;
		padding: 12px 14px;
		border-radius: 6px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.hero {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		margin-top: 24px;
		padding: 18px;
	}
	.identity {
		display: flex;
		align-items: center;
	}
	.identity,
	.identity > div {
		gap: 14px;
	}
	.identity .logo {
		display: grid;
		width: 58px;
		height: 58px;
		place-items: center;
		border-radius: 50%;
		background: var(--primary-100);
		color: var(--primary-700);
		font-size: var(--font-size-heading-7);
		font-weight: 700;
	}
	.identity > div > strong,
	.identity small {
		display: block;
	}
	.identity > div > strong {
		margin-top: 9px;
	}
	.identity small {
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.badges {
		display: flex;
		gap: 6px;
	}
	.exposure {
		display: grid;
		gap: 4px;
		text-align: right;
	}
	.exposure span,
	.exposure small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.metrics {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0;
		margin-top: 12px;
		padding: 0;
		overflow: hidden;
	}
	.metrics div {
		display: grid;
		gap: 5px;
		padding: 16px;
		border-right: 1px solid var(--border);
	}
	.metrics div:last-child {
		border: 0;
	}
	.metrics span,
	.metrics small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.metrics strong {
		font-size: var(--font-size-heading-7);
	}
	.danger-text {
		color: var(--danger);
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-top: 12px;
	}
	section {
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
		padding: 18px;
	}
	.section-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 14px;
		margin-bottom: 14px;
	}
	.section-heading h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.section-heading p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.section-heading > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin: 0;
	}
	dl div {
		display: grid;
		gap: 4px;
		padding: 10px;
		border-radius: 6px;
		background: var(--grayscale-50);
	}
	dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
		font-size: var(--font-size-body-sm);
	}
	.preview {
		margin-top: 14px;
		padding: 12px;
		border: 1px solid var(--primary-200);
		border-radius: 6px;
		background: var(--primary-100);
	}
	.preview strong {
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.preview p {
		margin: 5px 0 0;
		color: var(--primary-700);
		font-size: var(--font-size-caption);
	}
	.documents,
	.history {
		margin-top: 12px;
	}
	.document-list {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 8px;
	}
	.document-list article {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 10px;
		padding: 12px;
		border: 1px solid var(--border);
		border-radius: 7px;
	}
	.document-list article > div {
		display: grid;
		gap: 3px;
	}
	.document-list small,
	.document-list span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.contract-list {
		display: grid;
		gap: 8px;
	}
	.contract-list article {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 11px 12px;
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	.contract-list article > div {
		display: grid;
		gap: 4px;
	}
	.contract-list small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.alert {
		display: grid;
		justify-items: start;
		gap: 10px;
		padding: 14px;
		border: 1px solid color-mix(in srgb, var(--danger) 25%, white);
		border-radius: 7px;
		background: color-mix(in srgb, var(--danger) 5%, white);
	}
	.alert p {
		margin: 0;
		font-size: var(--font-size-body-sm);
	}
	.empty {
		display: grid;
		gap: 4px;
		padding: 20px;
		border: 1px dashed var(--grayscale-300);
		border-radius: 7px;
		text-align: center;
	}
	.empty span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.quality {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		margin-top: 12px;
	}
	.quality span {
		display: grid;
		gap: 5px;
		padding: 10px;
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.quality strong {
		color: var(--foreground);
		font-size: var(--font-size-body-sm);
	}
	.timeline {
		display: grid;
		gap: 0;
	}
	.timeline article {
		display: grid;
		grid-template-columns: 10px 1fr;
		gap: 10px;
	}
	.timeline article > span {
		width: 8px;
		height: 8px;
		margin-top: 5px;
		border-radius: 50%;
		background: var(--primary);
	}
	.timeline article > div {
		padding-bottom: 16px;
	}
	.timeline small {
		display: block;
		margin-top: 3px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.timeline p {
		margin: 5px 0 0;
		font-size: var(--font-size-body-sm);
	}
	@media (max-width: 1000px) {
		.metrics {
			grid-template-columns: repeat(3, 1fr);
		}
		.metrics div {
			border-bottom: 1px solid var(--border);
		}
		.document-list {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 760px) {
		.hero {
			align-items: flex-start;
			flex-direction: column;
		}
		.exposure {
			text-align: left;
		}
		.metrics {
			grid-template-columns: 1fr 1fr;
		}
		.grid {
			grid-template-columns: 1fr;
		}
		dl {
			grid-template-columns: 1fr;
		}
		.document-list article {
			grid-template-columns: 1fr;
		}
		.quality {
			grid-template-columns: 1fr;
		}
	}
</style>
