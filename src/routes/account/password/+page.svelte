<script lang="ts">
	import { changeAdminPassword } from '$lib/features/auth/api/admin-auth-api';
	import {
		passwordChangeErrorMessage,
		passwordRuleHint
	} from '$lib/features/auth/domain/admin-login';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// 입력한 비밀번호는 이 화면 메모리에만 둔다. 주소·브라우저 저장소에는 넣지 않는다.
	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let submitting = $state(false);
	let message = $state<{ tone: 'success' | 'error'; text: string } | null>(null);

	/**
	 * 새 비밀번호 두 칸이 같을 때만 지금 비밀번호와 함께 한 번 보낸다.
	 * 성공하면 Backend가 다른 기기의 로그인을 끝내고 이 브라우저는 새 세션으로 이어지므로, 입력을 비우고 그 사실을 알린다.
	 * 실패하면 입력은 그대로 두고 틀린 이유를 보여 준다.
	 */
	async function submit(event: SubmitEvent) {
		event.preventDefault();
		message = null;
		if (newPassword !== confirmPassword) {
			message = { tone: 'error', text: '새 비밀번호 두 칸이 서로 다릅니다.' };
			return;
		}
		submitting = true;
		try {
			await changeAdminPassword(fetch, { currentPassword, newPassword });
			currentPassword = '';
			newPassword = '';
			confirmPassword = '';
			message = {
				tone: 'success',
				text: '비밀번호를 바꿨습니다. 다른 기기에서는 로그아웃되었습니다.'
			};
		} catch (error) {
			message = { tone: 'error', text: passwordChangeErrorMessage(error) };
		} finally {
			submitting = false;
		}
	}
</script>

<PageHeader
	eyebrow="내 계정"
	title="비밀번호 변경"
	description="지금 비밀번호를 확인한 뒤 새 비밀번호로 바꿉니다. 바꾸면 다른 기기의 로그인은 모두 끝납니다."
/>
{#if !data.authRequired}<PageState
		title="로컬 개발 모드입니다"
		description="로그인 없이 쓰는 모드라 바꿀 비밀번호가 없습니다."
	/>
{:else}
	<section class="panel" aria-labelledby="password-title">
		<header><h2 id="password-title">새 비밀번호 정하기</h2></header>
		<form onsubmit={submit}>
			<label
				><span>지금 비밀번호</span><input
					type="password"
					name="currentPassword"
					autocomplete="current-password"
					required
					disabled={submitting}
					bind:value={currentPassword}
				/></label
			>
			<label
				><span>새 비밀번호</span><input
					type="password"
					name="newPassword"
					autocomplete="new-password"
					required
					disabled={submitting}
					bind:value={newPassword}
				/></label
			>
			<label
				><span>새 비밀번호 확인</span><input
					type="password"
					name="confirmPassword"
					autocomplete="new-password"
					required
					disabled={submitting}
					bind:value={confirmPassword}
				/></label
			>
			<p class="hint">{passwordRuleHint} 지금 비밀번호와 달라야 합니다.</p>
			<button class="primary" type="submit" disabled={submitting}
				>{submitting ? '처리 중…' : '비밀번호 바꾸기'}</button
			>
		</form>
	</section>
	{#if message}<p
			class="message"
			class:error={message.tone === 'error'}
			role={message.tone === 'error' ? 'alert' : 'status'}
		>
			{message.text}
		</p>{/if}
{/if}

<style>
	.panel {
		max-width: 520px;
		margin-top: 16px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.panel > header {
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	form {
		display: grid;
		gap: 14px;
		padding: 16px;
	}
	label {
		display: grid;
		gap: 6px;
	}
	label > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	input,
	button {
		min-height: 38px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
	}
	.hint {
		margin: 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	button {
		cursor: pointer;
		font-weight: var(--font-weight-semibold);
	}
	button:disabled {
		opacity: 0.65;
		cursor: default;
	}
	.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.message {
		max-width: 520px;
		margin: 16px 0 0;
		padding: 12px 14px;
		border-radius: 6px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.message.error {
		background: color-mix(in srgb, var(--danger) 8%, white);
		color: var(--danger);
	}
</style>
