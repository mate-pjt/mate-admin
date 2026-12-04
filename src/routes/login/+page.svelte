<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { googleAuthorizationUrl } from '$lib/features/auth/api/admin-auth-api';
	import { loginErrorMessage, safeReturnTo } from '$lib/features/auth/domain/admin-login';

	const errorMessage = $derived(loginErrorMessage(page.url.searchParams.get('error')));

	/** Google 로그인은 Backend가 시작하므로 fetch가 아니라 브라우저 주소를 옮긴다. */
	function loginWithGoogle() {
		window.location.assign(
			googleAuthorizationUrl(safeReturnTo(page.url.searchParams.get('returnTo')))
		);
	}
</script>

<svelte:head><title>관리자 로그인 · Mate Admin</title></svelte:head>

<main class="login-page">
	<section>
		<a class="brand" href={resolve('/')} aria-label="Mate Admin 홈"
			><span>M</span><strong>Mate Admin</strong></a
		>
		<div class="intro">
			<p>운영 콘솔</p>
			<h1>관리자 로그인</h1>
			<span
				>관리자로 등록된 Google 계정으로 로그인합니다. 승인과 재처리 기록은 이 계정으로 남습니다.</span
			>
		</div>
		<button type="button" onclick={loginWithGoogle}>Google로 로그인</button>
		{#if errorMessage}<p class="error" role="alert">{errorMessage}</p>{/if}
	</section>
</main>

<style>
	.login-page {
		display: grid;
		min-height: 100vh;
		place-items: center;
		padding: 24px;
		background: var(--grayscale-50);
	}
	.login-page > section {
		width: min(100%, 440px);
		padding: 32px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: white;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		width: fit-content;
	}
	.brand > span {
		display: grid;
		width: 34px;
		height: 34px;
		place-items: center;
		border-radius: 8px;
		background: var(--primary);
		color: white;
		font-weight: var(--font-weight-bold);
	}
	.intro {
		margin: 32px 0 24px;
	}
	.intro p {
		margin: 0 0 6px;
		color: var(--primary-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	h1 {
		margin: 0;
		font-size: var(--font-size-heading-5);
	}
	.intro span {
		display: block;
		margin-top: 8px;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	button {
		width: 100%;
		height: 42px;
		border: 0;
		border-radius: 6px;
		background: var(--primary);
		color: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.error {
		margin: 14px 0 0;
		color: var(--danger);
		font-size: var(--font-size-body-sm);
	}
</style>
