<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { apiBasePath } from '$lib/app/config/public-config';
	import { logoutAdmin } from '$lib/features/auth/api/admin-auth-api';
	import {
		adminRoleLabels,
		hasPermission,
		type AdminPermission
	} from '$lib/features/auth/domain/admin-session';
	import type { LayoutProps } from './$types';
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';

	let { data, children }: LayoutProps = $props();
	let menuOpen = $state(false);
	let loggingOut = $state(false);

	const navigation: Array<{
		group: string;
		// permission이 없는 메뉴는 로그인한 관리자 누구에게나 보인다.
		items: Array<{ href: string; label: string; permission?: AdminPermission }>;
	}> = [
		{
			group: '운영',
			items: [
				{ href: resolve('/'), label: '시스템 개요', permission: 'COLLECTION_RUN_READ' },
				{
					href: resolve('/collection-runs'),
					label: '수집 실행',
					permission: 'COLLECTION_RUN_READ'
				},
				{
					href: resolve('/collection-coverage'),
					label: '수집 범위 현황',
					permission: 'COLLECTION_RUN_READ'
				},
				{
					href: resolve('/collection-coverage/requests'),
					label: '구간 수집 요청',
					permission: 'COLLECTION_RUN_READ'
				},
				{
					href: resolve('/failed-jobs'),
					label: '실패·재처리',
					permission: 'PROCESSING_JOB_REPROCESS'
				},
				{
					href: resolve('/manual-collections'),
					label: '수동 수집',
					permission: 'MANUAL_COLLECTION_OPERATE'
				},
				{
					href: resolve('/incidents'),
					label: '장애·알림',
					permission: 'INCIDENT_READ'
				}
			]
		},
		{
			group: '데이터 검토',
			items: [
				{
					href: resolve('/a-value-reviews'),
					label: 'A값 구성요소',
					permission: 'A_VALUE_REVIEW'
				},
				{
					href: resolve('/region-mappings'),
					label: '지역 검색 매핑',
					permission: 'REGION_MAPPING_REVIEW'
				},
				{
					href: resolve('/license-mappings'),
					label: '업종·면허 매핑',
					permission: 'LICENSE_MAPPING_REVIEW'
				},
				{
					href: resolve('/data-quality'),
					label: '데이터 품질',
					permission: 'DATA_QUALITY_READ'
				}
			]
		},
		{
			group: '데이터 조회',
			items: [
				{
					href: resolve('/bid-notices'),
					label: '공고',
					permission: 'BID_NOTICE_READ'
				},
				{ href: resolve('/audit-events'), label: '감사 기록', permission: 'AUDIT_READ' }
			]
		},
		{
			group: '서비스 운영',
			items: [
				{
					href: resolve('/client-companies'),
					label: '시공회사',
					permission: 'CLIENT_COMPANY_MANAGE'
				},
				{
					href: resolve('/company-registration-disputes'),
					label: '회사 등록 분쟁',
					permission: 'CLIENT_COMPANY_MANAGE'
				},
				{
					href: resolve('/bid-companies'),
					label: '분석업체(메이트)',
					permission: 'BID_COMPANY_MANAGE'
				},
				{ href: resolve('/news'), label: '메이트 소식' },
				{
					href: resolve('/app-versions'),
					label: '웹 버전',
					permission: 'OPERATION_POLICY_READ'
				}
			]
		},
		{
			group: '관리',
			items: [
				{
					href: resolve('/admin-access'),
					label: '관리자·권한',
					permission: 'ADMIN_ACCESS_MANAGE'
				},
				{
					href: resolve('/operation-policies'),
					label: '운영 정책',
					permission: 'OPERATION_POLICY_READ'
				}
			]
		}
	];

	const isLogin = $derived(page.url.pathname === resolve('/login'));

	function isActive(href: string): boolean {
		const pathname = href.split('?')[0];
		return pathname === resolve('/')
			? page.url.pathname === pathname
			: page.url.pathname.startsWith(pathname);
	}

	/** Backend 세션을 끝내고 로그인 화면으로 간다. 로그인 화면 load는 세션을 다시 조회하지 않는다. */
	async function logout() {
		loggingOut = true;
		try {
			await logoutAdmin(fetch);
			await goto(resolve('/login'), { replaceState: true });
		} finally {
			loggingOut = false;
		}
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Mate Admin</title>
	<meta name="description" content="Mate 서비스의 수집 및 처리 상태를 관리하는 운영 콘솔" />
</svelte:head>

{#if isLogin}
	{@render children()}
{:else}
	<div class="app-shell">
		<header class="mobile-header">
			<a class="brand" href={resolve('/')} aria-label="Mate Admin 홈">
				<span class="brand-mark" aria-hidden="true">M</span><strong>Mate Admin</strong>
			</a>
			<button
				type="button"
				aria-label="관리자 메뉴"
				aria-expanded={menuOpen}
				onclick={() => (menuOpen = !menuOpen)}
			>
				{menuOpen ? '닫기' : '메뉴'}
			</button>
		</header>

		<aside class:open={menuOpen} class="sidebar">
			<a class="brand desktop-brand" href={resolve('/')} aria-label="Mate Admin 홈">
				<span class="brand-mark" aria-hidden="true">M</span>
				<span class="brand-name"><strong>Mate</strong><small>Admin</small></span>
			</a>

			<nav aria-label="관리자 메뉴">
				{#each navigation as section (section.group)}
					<div class="nav-group">
						<p>{section.group}</p>
						{#each section.items.filter((item) => !item.permission || hasPermission(data.adminSession, item.permission)) as item (item.href)}
							<!-- href is pre-resolved when the navigation contract is declared. -->
							<!-- eslint-disable svelte/no-navigation-without-resolve -->
							<a
								class:active={isActive(item.href)}
								class="nav-item"
								href={item.href}
								aria-current={isActive(item.href) ? 'page' : undefined}
								onclick={() => (menuOpen = false)}
							>
								<span class="nav-indicator" aria-hidden="true"></span>
								<span>{item.label}</span>
							</a>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						{/each}
					</div>
				{/each}
			</nav>

			<div class="account">
				{#if data.adminSession}
					<div>
						<strong class="admin-email">{data.adminSession.email}</strong><span class="admin-role"
							>{adminRoleLabels[data.adminSession.role]}</span
						>
					</div>
				{/if}
				{#if data.authRequired}
					<a
						class="account-link"
						href={resolve('/account/password')}
						onclick={() => (menuOpen = false)}>비밀번호 변경</a
					>
					<button type="button" disabled={loggingOut} onclick={logout}>
						{loggingOut ? '처리 중…' : '로그아웃'}
					</button>
				{:else}
					<small>로컬 개발 모드</small>
				{/if}
				<code>{apiBasePath}</code>
			</div>
		</aside>

		<main>{@render children()}</main>
	</div>
{/if}

<style>
	.app-shell {
		display: grid;
		grid-template-columns: 232px minmax(0, 1fr);
		min-height: 100vh;
	}

	.sidebar {
		position: sticky;
		top: 0;
		z-index: 20;
		display: flex;
		height: 100vh;
		flex-direction: column;
		padding: 24px 16px 18px;
		border-right: 1px solid var(--grayscale-800);
		background: var(--grayscale-900);
		color: var(--basic-white);
	}

	.mobile-header {
		display: none;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 40px;
		border-radius: 6px;
	}

	.desktop-brand {
		padding: 0 8px;
	}

	.brand-mark {
		display: grid;
		width: 32px;
		height: 32px;
		place-items: center;
		border-radius: 8px;
		background: var(--primary-400);
		font-size: var(--font-size-body);
		font-weight: var(--font-weight-bold);
	}

	.brand-name {
		display: grid;
	}

	.brand-name small {
		color: var(--grayscale-400);
		font-size: var(--font-size-caption);
	}

	nav {
		display: grid;
		gap: 22px;
		margin-top: 28px;
		overflow-y: auto;
		scrollbar-color: var(--grayscale-700) transparent;
		scrollbar-width: thin;
	}

	.nav-group {
		display: grid;
		gap: 4px;
	}

	.nav-group > p {
		margin: 0 12px 4px;
		color: var(--grayscale-600);
		font-size: var(--font-size-caption-sm);
		font-weight: var(--font-weight-semibold);
		text-transform: uppercase;
	}

	.nav-item {
		display: flex;
		min-height: 38px;
		align-items: center;
		gap: 10px;
		padding: 0 12px;
		border-radius: 6px;
		color: var(--grayscale-300);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-medium);
	}

	.nav-item:hover,
	.nav-item.active {
		background: var(--grayscale-800);
		color: var(--basic-white);
	}

	.nav-indicator {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--grayscale-600);
	}

	.nav-item.active .nav-indicator {
		background: var(--primary-400);
	}

	.account {
		display: grid;
		gap: 9px;
		margin-top: auto;
		padding: 14px 8px 0;
		border-top: 1px solid var(--grayscale-800);
	}

	.account strong,
	.account span {
		display: block;
	}

	.account strong {
		font-size: var(--font-size-body-sm);
		overflow-wrap: anywhere;
	}

	.account span,
	.account small,
	.account code {
		color: var(--grayscale-500);
		font-size: var(--font-size-caption);
	}

	.account-link {
		width: fit-content;
		color: var(--grayscale-300);
		font-size: var(--font-size-caption);
	}

	.account-link:hover {
		color: var(--basic-white);
	}

	.account button {
		width: fit-content;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--grayscale-300);
		font-size: var(--font-size-caption);
		cursor: pointer;
	}

	main {
		width: min(100%, 1480px);
		min-width: 0;
		padding: 32px 36px 48px;
	}

	@media (max-width: 760px) {
		.app-shell {
			grid-template-columns: minmax(0, 1fr);
			padding-top: 58px;
		}

		.mobile-header {
			position: fixed;
			inset: 0 0 auto;
			z-index: 30;
			display: flex;
			height: 58px;
			align-items: center;
			justify-content: space-between;
			padding: 8px 16px;
			background: var(--grayscale-900);
			color: white;
		}

		.mobile-header .brand {
			font-size: var(--font-size-body-sm);
		}

		.mobile-header button {
			min-height: 34px;
			padding: 0 10px;
			border: 1px solid var(--grayscale-700);
			border-radius: 6px;
			background: var(--grayscale-800);
			color: white;
		}

		.sidebar {
			position: fixed;
			inset: 58px 0 0;
			display: none;
			width: 100%;
			height: calc(100vh - 58px);
		}

		.sidebar.open {
			display: flex;
		}

		.desktop-brand {
			display: none;
		}

		nav {
			margin-top: 4px;
		}

		main {
			padding: 24px 16px 36px;
		}
	}
</style>
