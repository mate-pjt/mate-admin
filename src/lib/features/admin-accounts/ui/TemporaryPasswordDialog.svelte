<script lang="ts">
	import { formatDateTime } from '$lib/ui/format';

	let {
		email,
		temporaryPassword,
		expiresAt,
		onclose
	}: {
		email: string;
		temporaryPassword: string;
		expiresAt: string;
		onclose: () => void;
	} = $props();

	let copyState = $state<'idle' | 'copied' | 'failed'>('idle');
	// 열리면 '복사'에 초점을 둔다. '닫기'에 두면 Enter 한 번에 값을 보기도 전에 닫혀 다시 볼 수 없다.
	let copyButton = $state<HTMLButtonElement>();

	$effect(() => {
		queueMicrotask(() => copyButton?.focus());
	});

	/** 임시 비밀번호를 클립보드에 넣는다. 브라우저가 막으면 직접 선택해 복사하도록 안내한다. */
	async function copy() {
		try {
			await navigator.clipboard.writeText(temporaryPassword);
			copyState = 'copied';
		} catch {
			copyState = 'failed';
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!--
	발급 응답의 임시 비밀번호를 이 대화상자에서만 한 번 보여 준다. 닫으면 부모가 값을 버리므로 다시 볼 수 없다.
	배경을 눌러 실수로 닫히지 않게 닫기는 버튼과 Esc로만 한다.
-->
<div class="backdrop" role="presentation">
	<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="temporary-password-title">
		<header>
			<h2 id="temporary-password-title">임시 비밀번호를 발급했습니다</h2>
			<p>{email}</p>
		</header>
		<div class="body">
			<div class="value">
				<code aria-label="임시 비밀번호">{temporaryPassword}</code>
				<button bind:this={copyButton} type="button" onclick={copy}>복사</button>
			</div>
			{#if copyState === 'copied'}<p class="note" role="status">복사했습니다.</p>
			{:else if copyState === 'failed'}<p class="note" role="alert">
					복사하지 못했습니다. 값을 직접 선택해 복사해주세요.
				</p>{/if}
			<p class="warning">
				이 창을 닫으면 다시 볼 수 없습니다. 본인에게만 따로 전해주세요. {formatDateTime(
					expiresAt
				)}까지 쓸 수 있고, 첫 로그인 때 새 비밀번호를 정해야 합니다.
			</p>
		</div>
		<footer>
			<button class="primary" type="button" onclick={onclose}>닫기</button>
		</footer>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgb(0 0 0 / 0.46);
	}
	.dialog {
		width: min(100%, 460px);
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		box-shadow: 0 18px 60px rgb(0 0 0 / 0.2);
	}
	header {
		padding: 18px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p {
		margin: 6px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
	}
	.body {
		display: grid;
		gap: 10px;
		padding: 18px;
	}
	.value {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	code {
		flex: 1;
		padding: 10px 12px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--grayscale-50);
		font-size: var(--font-size-body);
		letter-spacing: 0.04em;
		user-select: all;
	}
	.note {
		margin: 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.warning {
		margin: 0;
		padding: 10px 12px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--danger) 8%, white);
		color: var(--danger);
		font-size: var(--font-size-body-sm);
		line-height: 1.55;
	}
	footer {
		display: flex;
		justify-content: flex-end;
		padding: 14px 18px;
	}
	button {
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
</style>
