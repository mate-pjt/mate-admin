<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDateTime } from '$lib/ui/format';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import Pagination from '$lib/ui/pagination/Pagination.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let feedback = $state<string | null>(null);
	let tab = $state<'USERS' | 'ROLES'>('USERS');
	const planned = (action: string) =>
		(feedback = `${action} 화면은 준비되었습니다. 인증·권한 Backend 연결 후 실제 반영됩니다.`);
	const roles = [
		{ name: '최고 관리자', users: 1, scope: '모든 조회·변경·권한 관리', permissions: 12 },
		{ name: '운영 관리자', users: 1, scope: '수집 실행·재처리·공고 운영', permissions: 7 },
		{ name: '데이터 검토자', users: 1, scope: 'A값·지역·면허 매핑 검토', permissions: 5 },
		{ name: '조회 전용', users: 1, scope: '운영 현황과 공고 조회', permissions: 3 }
	];
</script>

<PageHeader
	eyebrow="관리"
	title="관리자·권한"
	description="관리자 계정, 역할과 변경 권한을 최소 권한 원칙으로 관리합니다."
	>{#snippet actions()}<button class="primary" type="button" onclick={() => planned('관리자 초대')}
			>관리자 초대</button
		>{/snippet}</PageHeader
>
<aside class="notice">
	<strong>배포 전 필수</strong><span
		>현재 로컬 개발 모드는 인증이 생략됩니다. 운영 환경에서는 로그인, 세션, CSRF, MFA와 서버 권한
		검사가 필요합니다.</span
	>
</aside>
{#if feedback}<p class="feedback" role="status">{feedback}</p>{/if}
<nav class="tabs" aria-label="관리자 권한 보기">
	<button class:active={tab === 'USERS'} onclick={() => (tab = 'USERS')}>관리자 계정</button><button
		class:active={tab === 'ROLES'}
		onclick={() => (tab = 'ROLES')}>역할·권한</button
	>
</nav>
{#if tab === 'USERS'}<form class="filters" method="GET">
		<label
			><span>상태</span><select name="status" value={data.query.status}
				><option value="">전체</option><option value="ACTIVE">활성</option><option value="INVITED"
					>초대 대기</option
				><option value="SUSPENDED">중지</option></select
			></label
		><label class="grow"
			><span>검색</span><input
				name="keyword"
				value={data.query.keyword}
				placeholder="이름, 이메일, 역할"
			/></label
		><button type="submit">조회</button><a href={resolve('/admin-access')}>초기화</a>
	</form>
	<section class="panel">
		<header>
			<div>
				<h2>관리자 계정</h2>
				<p>로그인 상태와 보안 설정을 확인합니다.</p>
			</div>
			<span>{data.pagination.totalElements}명</span>
		</header>
		{#if data.administrators.length}<div class="table-region">
				<table>
					<thead
						><tr
							><th>관리자</th><th>역할</th><th>상태</th><th>MFA</th><th>마지막 로그인</th><th
								>관리</th
							></tr
						></thead
					><tbody
						>{#each data.administrators as admin (admin.id)}<tr
								><td><strong>{admin.name}</strong><small>{admin.email} · {admin.id}</small></td><td
									>{admin.role}</td
								><td
									><StatusBadge
										label={admin.status === 'ACTIVE' ? '활성' : '초대 대기'}
										tone={admin.status === 'ACTIVE' ? 'success' : 'warning'}
										compact
									/></td
								><td
									><StatusBadge
										label={admin.mfa ? '설정' : '미설정'}
										tone={admin.mfa ? 'success' : 'warning'}
										compact
									/></td
								><td>{formatDateTime(admin.lastLoginAt)}</td><td
									><button type="button" onclick={() => planned(`${admin.name} 계정 관리`)}
										>관리</button
									></td
								></tr
							>{/each}</tbody
					>
				</table>
			</div>{:else}<PageState
				title="조건에 맞는 관리자가 없습니다."
				description="필터를 초기화하세요."
			/>{/if}
		<Pagination
			page={data.pagination.page}
			totalPages={data.pagination.totalPages}
			totalElements={data.pagination.totalElements}
			pageSize={data.pagination.size}
		/>
	</section>{:else}<section class="role-grid">
		{#each roles as role (role.name)}<article>
				<header>
					<div>
						<h2>{role.name}</h2>
						<span>{role.users}명</span>
					</div>
					<p>{role.scope}</p>
				</header>
				<dl>
					<div>
						<dt>허용 권한</dt>
						<dd>{role.permissions}개</dd>
					</div>
					<div>
						<dt>민감 명령</dt>
						<dd>{role.name === '최고 관리자' ? '승인 가능' : '별도 승인 필요'}</dd>
					</div>
				</dl>
				<button type="button" onclick={() => planned(`${role.name} 권한 편집`)}>권한 상세</button>
			</article>{/each}
	</section>{/if}

<style>
	.primary,
	.filters button,
	.filters a,
	td button,
	.role-grid button {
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
	.primary,
	.filters button {
		border-color: var(--primary);
		background: var(--primary);
		color: white;
	}
	.notice {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-top: 24px;
		padding: 13px 15px;
		border: 1px solid color-mix(in srgb, var(--warning) 40%, white);
		border-radius: 8px;
		background: color-mix(in srgb, var(--warning) 7%, white);
		color: #713b00;
		font-size: var(--font-size-body-sm);
	}
	.feedback {
		padding: 12px 14px;
		border-radius: 6px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.tabs {
		display: flex;
		gap: 4px;
		margin: 16px 0 12px;
		border-bottom: 1px solid var(--border);
	}
	.tabs button {
		padding: 11px 14px;
		border: 0;
		border-bottom: 2px solid transparent;
		background: white;
		color: var(--muted);
		font-weight: 600;
		cursor: pointer;
	}
	.tabs button.active {
		border-color: var(--primary);
		color: var(--primary-700);
	}
	.filters {
		display: flex;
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
	}
	.filters input,
	.filters select {
		width: 100%;
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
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
		min-width: 900px;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 12px 14px;
		border-bottom: 1px solid var(--border);
		text-align: left;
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
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.role-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 12px;
	}
	.role-grid article {
		display: grid;
		gap: 16px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.role-grid article header div {
		display: flex;
		justify-content: space-between;
	}
	.role-grid article header span {
		color: var(--primary-700);
		font-size: var(--font-size-body-sm);
		font-weight: 700;
	}
	.role-grid dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin: 0;
	}
	.role-grid dl div {
		display: grid;
		gap: 4px;
		padding: 10px;
		background: var(--grayscale-50);
		border-radius: 6px;
	}
	.role-grid dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.role-grid dd {
		margin: 0;
		font-size: var(--font-size-body-sm);
		font-weight: 600;
	}
	.role-grid button {
		width: fit-content;
	}
	@media (max-width: 760px) {
		.notice {
			flex-direction: column;
		}
		.filters {
			align-items: stretch;
			flex-direction: column;
		}
		.role-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
