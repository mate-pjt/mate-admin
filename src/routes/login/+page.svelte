<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { ApiError } from '$lib/api/api-error';
	import { completeInitialPassword, loginAdmin } from '$lib/features/auth/api/admin-auth-api';
	import {
		loginErrorMessage,
		passwordRuleHint,
		safeReturnTo
	} from '$lib/features/auth/domain/admin-login';

	// 아이디와 임시 비밀번호는 이 화면 메모리에만 둔다. 주소·브라우저 저장소에는 넣지 않는다.
	let step = $state<'login' | 'initial'>('login');
	let loginId = $state('');
	let password = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let errorMessage = $state<string | null>(null);
	let submitting = $state(false);

	/** 로그인되면 원래 보려던 화면으로 가면서, 화면 위쪽 관리자 정보를 새 세션으로 다시 읽는다. */
	async function enter() {
		const target = safeReturnTo(page.url.searchParams.get('returnTo'));
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- safeReturnTo가 같은 출처 경로만 남긴다.
		await goto(target, { invalidateAll: true, replaceState: true });
	}

	/**
	 * 아이디·비밀번호로 로그인한다. Backend가 임시 비밀번호라고 답하면(403 ADMIN_PASSWORD_CHANGE_REQUIRED)
	 * 같은 화면에서 새 비밀번호 설정 단계로 바꾸고, 다른 실패는 문구로 보여 준다.
	 */
	async function submitLogin(event: SubmitEvent) {
		event.preventDefault();
		submitting = true;
		errorMessage = null;
		try {
			await loginAdmin(fetch, { loginId, password });
			await enter();
		} catch (error) {
			if (error instanceof ApiError && error.code === 'ADMIN_PASSWORD_CHANGE_REQUIRED') {
				step = 'initial';
			} else {
				errorMessage = loginErrorMessage(error);
			}
		} finally {
			submitting = false;
		}
	}

	/** 새 비밀번호 단계를 그만두고 로그인 단계로 돌아간다. 메모리에 둔 비밀번호도 지운다. */
	function backToLogin() {
		step = 'login';
		password = '';
		newPassword = '';
		confirmPassword = '';
		errorMessage = null;
	}

	/**
	 * 새 비밀번호를 두 번 받아 같으면 임시 비밀번호와 함께 보내고, 성공하면 바로 로그인 상태로 들어간다.
	 * 규칙 위반이면 Backend가 알려 준 어긴 규칙을 보여 주고 같은 단계에 머문다.
	 */
	async function submitInitialPassword(event: SubmitEvent) {
		event.preventDefault();
		errorMessage = null;
		if (newPassword !== confirmPassword) {
			errorMessage = '새 비밀번호 두 칸이 서로 다릅니다.';
			return;
		}
		submitting = true;
		try {
			await completeInitialPassword(fetch, { loginId, temporaryPassword: password, newPassword });
			await enter();
		} catch (error) {
			errorMessage = loginErrorMessage(error);
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head><title>관리자 로그인 · Mate Admin</title></svelte:head>

<main class="login-page">
	<section>
		<a class="brand" href={resolve('/')} aria-label="Mate Admin 홈"
			><span>M</span><strong>Mate Admin</strong></a
		>
		{#if step === 'login'}
			<div class="intro">
				<p>운영 콘솔</p>
				<h1>관리자 로그인</h1>
				<span
					>관리자로 등록된 이메일과 비밀번호로 로그인합니다. 승인과 재처리 기록은 이 계정으로
					남습니다.</span
				>
			</div>
			<form onsubmit={submitLogin}>
				<label
					>아이디(이메일)<input
						type="email"
						name="loginId"
						autocomplete="username"
						required
						bind:value={loginId}
					/></label
				>
				<label
					>비밀번호<input
						type="password"
						name="password"
						autocomplete="current-password"
						required
						bind:value={password}
					/></label
				>
				<button type="submit" disabled={submitting}>로그인</button>
			</form>
		{:else}
			<div class="intro">
				<p>처음 로그인</p>
				<h1>새 비밀번호 설정</h1>
				<span>임시 비밀번호로 로그인했습니다. 앞으로 쓸 비밀번호를 정하면 바로 들어갑니다.</span>
			</div>
			<form onsubmit={submitInitialPassword}>
				<label
					>새 비밀번호<input
						type="password"
						name="newPassword"
						autocomplete="new-password"
						required
						bind:value={newPassword}
					/></label
				>
				<label
					>새 비밀번호 확인<input
						type="password"
						name="confirmPassword"
						autocomplete="new-password"
						required
						bind:value={confirmPassword}
					/></label
				>
				<p class="hint">{passwordRuleHint}</p>
				<button type="submit" disabled={submitting}>비밀번호 정하고 들어가기</button>
				<button type="button" class="secondary" disabled={submitting} onclick={backToLogin}
					>로그인 화면으로</button
				>
			</form>
		{/if}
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
	form {
		display: grid;
		gap: 14px;
	}
	label {
		display: grid;
		gap: 6px;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
	}
	input {
		height: 40px;
		padding: 0 12px;
		border: 1px solid var(--border);
		border-radius: 6px;
		font: inherit;
		font-weight: normal;
	}
	.hint {
		margin: 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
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
	button.secondary {
		background: white;
		border: 1px solid var(--border);
		color: var(--foreground);
	}
	button:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.error {
		margin: 14px 0 0;
		color: var(--danger);
		font-size: var(--font-size-body-sm);
	}
</style>
