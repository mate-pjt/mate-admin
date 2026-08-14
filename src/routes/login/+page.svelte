<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { loginAdmin } from '$lib/features/auth/api/admin-auth-api';

	let pending = $state(false);
	let errorMessage = $state<string | null>(null);

	function safeRedirect(): string {
		const value = page.url.searchParams.get('redirect');
		return value?.startsWith('/') && !value.startsWith('//') ? value : resolve('/');
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const form = new FormData(event.currentTarget as HTMLFormElement);
		pending = true;
		errorMessage = null;
		try {
			await loginAdmin(fetch, String(form.get('email')).trim(), String(form.get('password')));
			await invalidateAll();
			// safeRedirect rejects protocol-relative and external URLs.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(safeRedirect(), { replaceState: true });
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : '로그인하지 못했습니다.';
		} finally {
			pending = false;
		}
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
			<span>승인과 재처리 기록은 로그인한 관리자 계정으로 남습니다.</span>
		</div>
		<form onsubmit={submit}>
			<label
				><span>이메일</span><input
					type="email"
					name="email"
					autocomplete="username"
					required
				/></label
			>
			<label
				><span>비밀번호</span><input
					type="password"
					name="password"
					autocomplete="current-password"
					required
				/></label
			>
			<button type="submit" disabled={pending}>{pending ? '로그인 중…' : '로그인'}</button>
			{#if errorMessage}<p class="error" role="alert">{errorMessage}</p>{/if}
		</form>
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
	}
	label span {
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	input {
		height: 42px;
		padding: 0 12px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
	}
	button {
		height: 42px;
		border: 0;
		border-radius: 6px;
		background: var(--primary);
		color: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	.error {
		margin: 0;
		color: var(--danger);
		font-size: var(--font-size-body-sm);
	}
</style>
