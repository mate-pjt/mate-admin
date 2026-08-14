<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		clientCompanyStatusLabel,
		noticeInterestStageLabel,
		type NoticeInterestStage
	} from '$lib/features/client-companies/domain/client-company';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tabs = $derived([
		{ id: 'overview', label: '회사 개요' },
		{ id: 'notices', label: '관심 공고', count: data.company.noticeActivities.length },
		{ id: 'recommendations', label: '추천 조건' }
	]);
	const stageTone = (stage: NoticeInterestStage) => (stage === 'SAVED' ? 'warning' : 'neutral');
	const maskBusinessNumber = (value: string) =>
		`${value.slice(0, 3)}-${value.slice(3, 5)}-${value.slice(5)}`;
	const amount = (value: number | null) => (value === null ? '미발표' : `${formatNumber(value)}원`);
</script>

<PageHeader
	eyebrow={data.company.id}
	title={data.company.name}
	description="시공회사의 기본정보, 관심 공고와 추천 조건을 확인합니다."
>
	{#snippet actions()}<a class="button" href={resolve('/client-companies')}>목록으로</a>{/snippet}
</PageHeader>

<section class="company-bar">
	<div class="identity">
		<span class="logo" aria-hidden="true">{data.company.name.replace('(주)', '').slice(0, 1)}</span>
		<div>
			<div class="badges">
				<StatusBadge
					label={clientCompanyStatusLabel[data.company.status]}
					tone={data.company.status === 'ACTIVE'
						? 'success'
						: data.company.status === 'PENDING_REVIEW'
							? 'warning'
							: 'danger'}
				/>
			</div>
			<strong>{data.company.industries.join(' · ')}</strong><small
				>{data.company.licenses.join(' · ')}</small
			>
		</div>
	</div>
	<div class="last-active">
		<span>최근 활동</span><strong>{formatDateTime(data.company.lastActiveAt)}</strong>
	</div>
</section>

<nav class="tabs" aria-label="시공회사 상세 메뉴">
	{#each tabs as tab (tab.id)}<a
			class:active={data.tab === tab.id}
			href={resolve(`/client-companies/${data.company.id}?tab=${tab.id}`)}
			>{tab.label}{#if tab.count !== undefined}<span>{tab.count}</span>{/if}</a
		>{/each}
</nav>

{#if data.tab === 'overview'}
	<section class="metrics" aria-label="회사 이용 지표">
		<div>
			<span>최근 조회</span><strong
				>{data.company.noticeActivities.filter((item) => item.stage === 'VIEWED').length}건</strong
			><small>최근 30일</small>
		</div>
		<div>
			<span>관심 공고</span><strong
				>{data.company.noticeActivities.filter((item) => item.stage === 'SAVED').length}건</strong
			><small>직접 저장</small>
		</div>
	</section>
	<div class="grid">
		<section>
			<div class="section-heading">
				<div>
					<h2>사업자 정보</h2>
					<p>가입 시 제출한 회사 기본정보입니다.</p>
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
				<div class="wide">
					<dt>주소</dt>
					<dd>{data.company.address}</dd>
				</div>
			</dl>
		</section>
		<section>
			<div class="section-heading">
				<div>
					<h2>업종·면허</h2>
					<p>참가 가능 공고 추천의 핵심 기준입니다.</p>
				</div>
			</div>
			<div class="tag-group">
				<span class="label">업종</span>{#each data.company.industries as item (item)}<strong
						>{item}</strong
					>{/each}
			</div>
			<div class="tag-group">
				<span class="label">보유 면허</span>{#each data.company.licenses as item (item)}<strong
						>{item}</strong
					>{/each}
			</div>
			<div class="callout">
				<strong>추천 상태 정상</strong>
				<p>현재 면허와 지역 기준으로 공고 추천이 생성되고 있습니다.</p>
			</div>
		</section>
	</div>
{:else if data.tab === 'notices'}
	<section class="notice-summary" aria-label="공고 관심 단계 요약">
		{#each ['VIEWED', 'SAVED'] as stage (stage)}<div>
				<span>{noticeInterestStageLabel[stage as NoticeInterestStage]}</span><strong
					>{data.company.noticeActivities.filter((item) => item.stage === stage).length}</strong
				>
			</div>{/each}
	</section>
	<section class="panel">
		<div class="section-heading">
			<div>
				<h2>관심·최근 조회 공고</h2>
				<p>회사가 관심 등록했거나 최근 확인한 공고입니다.</p>
			</div>
		</div>
		{#if data.company.noticeActivities.length}<div class="notice-list">
				{#each data.company.noticeActivities as notice (notice.id)}<article>
						<div class="notice-main">
							<div class="notice-top">
								<StatusBadge
									label={noticeInterestStageLabel[notice.stage]}
									tone={stageTone(notice.stage)}
									compact
								/><span>매칭 {notice.matchScore}점</span>
							</div>
							<a href={resolve(`/bid-notices/${notice.noticeId}?mock=true`)}>{notice.title}</a
							><small
								>{notice.publicNumber} · {notice.organization} · {notice.region} · {notice.industry}</small
							>
							<div class="reasons">
								{#each notice.matchReasons as reason (reason)}<span>{reason}</span>{/each}
							</div>
						</div>
						<dl>
							<div>
								<dt>기초금액</dt>
								<dd>{amount(notice.baseAmount)}</dd>
							</div>
							<div>
								<dt>A값</dt>
								<dd>{notice.aValueReady ? '수집 완료' : '미도착'}</dd>
							</div>
							<div>
								<dt>마감</dt>
								<dd>{formatDateTime(notice.deadlineAt)}</dd>
							</div>
							<div>
								<dt>행동</dt>
								<dd>{notice.actor} · {formatDateTime(notice.actedAt)}</dd>
							</div>
						</dl>
					</article>{/each}
			</div>{:else}<PageState
				title="기록된 공고 행동이 없습니다."
				description="회사가 공고를 조회하거나 관심 등록하면 여기에 표시됩니다."
			/>{/if}
	</section>
{:else if data.tab === 'recommendations'}
	<div class="grid">
		<section>
			<div class="section-heading">
				<div>
					<h2>추천 포함 조건</h2>
					<p>맞춤 공고를 만들 때 사용하는 회사 선호입니다.</p>
				</div>
			</div>
			<dl>
				<div>
					<dt>관심 지역</dt>
					<dd>{data.company.preferredRegions.join(', ')}</dd>
				</div>
				<div>
					<dt>관심 금액</dt>
					<dd>
						{formatNumber(data.company.preferredAmountMin)}원 – {formatNumber(
							data.company.preferredAmountMax
						)}원
					</dd>
				</div>
				<div class="wide">
					<dt>관심 키워드</dt>
					<dd>{data.company.keywords.join(', ')}</dd>
				</div>
				<div class="wide">
					<dt>보유 면허</dt>
					<dd>{data.company.licenses.join(', ')}</dd>
				</div>
			</dl>
		</section>
		<section>
			<div class="section-heading">
				<div>
					<h2>추천 제외 조건</h2>
					<p>추천 결과에서 자동으로 감점하거나 제외합니다.</p>
				</div>
			</div>
			{#if data.company.excludedKeywords.length}<div class="tag-group">
					{#each data.company.excludedKeywords as item (item)}<strong class="exclude">{item}</strong
						>{/each}
				</div>{:else}<div class="empty">
					<strong>등록한 제외 조건이 없습니다.</strong><span
						>모든 지역과 키워드를 추천 대상으로 봅니다.</span
					>
				</div>{/if}
			<div class="callout">
				<strong>추천 설명 가능</strong>
				<p>각 공고의 매칭 점수와 포함·제외 근거를 공고 행동 탭에서 확인할 수 있습니다.</p>
			</div>
		</section>
	</div>
{/if}

<style>
	.button {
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
	.company-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		margin-top: 24px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
	}
	.identity {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.logo {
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
	.badges {
		display: flex;
		gap: 6px;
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
	.last-active {
		display: grid;
		gap: 4px;
		text-align: right;
	}
	.last-active span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.tabs {
		display: flex;
		gap: 4px;
		margin: 12px 0;
		padding: 5px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
		overflow-x: auto;
	}
	.tabs a {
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
	.tabs a.active {
		background: var(--primary-100);
		color: var(--primary-800);
	}
	.tabs span {
		display: grid;
		min-width: 20px;
		height: 20px;
		place-items: center;
		border-radius: 999px;
		background: white;
		font-size: var(--font-size-caption);
	}
	section {
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
		padding: 18px;
	}
	.metrics {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 0;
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
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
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
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin: 0;
	}
	dl div {
		display: grid;
		gap: 4px;
		padding: 10px;
		border-radius: 6px;
		background: var(--grayscale-50);
	}
	dl .wide {
		grid-column: 1/-1;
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
	.tag-group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 7px;
		margin-bottom: 14px;
	}
	.tag-group .label {
		width: 100%;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.tag-group strong,
	.reasons span {
		padding: 6px 9px;
		border-radius: 6px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-caption);
	}
	.tag-group strong.exclude {
		background: var(--grayscale-100);
		color: var(--grayscale-700);
	}
	.callout {
		margin-top: 14px;
		padding: 12px;
		border: 1px solid var(--primary-200);
		border-radius: 6px;
		background: var(--primary-100);
	}
	.callout strong {
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.callout p {
		margin: 5px 0 0;
		color: var(--primary-700);
		font-size: var(--font-size-caption);
	}
	.notice-summary {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 0;
		margin-bottom: 12px;
		padding: 0;
		overflow: hidden;
	}
	.notice-summary div {
		display: grid;
		gap: 4px;
		padding: 14px;
		border-right: 1px solid var(--border);
	}
	.notice-summary div:last-child {
		border: 0;
	}
	.notice-summary span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.notice-summary strong {
		font-size: var(--font-size-heading-7);
	}
	.notice-list {
		display: grid;
		gap: 10px;
	}
	.notice-list article {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(460px, 1fr);
		gap: 16px;
		padding: 15px;
		border: 1px solid var(--border);
		border-radius: 7px;
	}
	.notice-main {
		min-width: 0;
	}
	.notice-top {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.notice-top > span {
		color: var(--primary-700);
		font-size: var(--font-size-caption);
		font-weight: 700;
	}
	.notice-main > a {
		display: block;
		margin-top: 9px;
		font-weight: 700;
	}
	.notice-main > small {
		display: block;
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.reasons {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
		margin-top: 9px;
	}
	.reasons span {
		padding: 4px 7px;
	}
	.notice-list dl {
		grid-template-columns: repeat(2, 1fr);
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
	@media (max-width: 1000px) {
		.notice-summary {
			grid-template-columns: repeat(2, 1fr);
		}
		.notice-list article {
			grid-template-columns: 1fr;
		}
		.grid {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 760px) {
		.company-bar {
			align-items: flex-start;
			flex-direction: column;
		}
		.last-active {
			text-align: left;
		}
		.metrics {
			grid-template-columns: 1fr 1fr;
		}
		.notice-summary {
			grid-template-columns: 1fr 1fr;
		}
		dl {
			grid-template-columns: 1fr;
		}
		dl .wide {
			grid-column: auto;
		}
	}
</style>
