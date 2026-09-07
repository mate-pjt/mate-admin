<script lang="ts">
	import { onMount, tick } from 'svelte';
	let {
		description,
		busy,
		onconfirm,
		oncancel,
		returnFocus,
		fallbackFocus
	}: {
		description: string;
		busy: boolean;
		onconfirm: () => void;
		oncancel: () => void;
		returnFocus: HTMLElement | null;
		fallbackFocus: () => void;
	} = $props();
	let dialog: HTMLDialogElement;
	let cancelButton: HTMLButtonElement;

	// 모달로 열어 배경을 비활성화하고 안전한 취소 버튼에서 시작한다. 닫힌 뒤 원래 조작 위치로 복귀한다.
	onMount(() => {
		dialog.showModal();
		cancelButton.focus();
		return () => {
			dialog.close();
			void tick().then(() => {
				if (returnFocus?.isConnected && !returnFocus.matches(':disabled')) returnFocus.focus();
				else fallbackFocus();
			});
		};
	});
	// 전송 중에는 버튼이 비활성화되므로 대화상자 자체가 키보드 포커스를 보유한다.
	$effect(() => {
		if (busy) dialog?.focus();
	});

	/** Escape의 기본 닫기를 막고 확인 대기일 때만 취소한다. 전송 중 취소로 오인되지 않게 한다. */
	function cancel(event: Event) {
		event.preventDefault();
		if (!busy) oncancel();
	}
	/** Tab·Shift+Tab을 대화상자 안에서 순환시킨다. 전송 중에는 포커스를 대화상자에 유지한다. */
	function containFocus(event: KeyboardEvent) {
		if (event.key !== 'Tab') return;
		const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
		const first = buttons[0];
		const last = buttons.at(-1);
		if (!first) {
			event.preventDefault();
			dialog.focus();
		} else if (
			event.shiftKey &&
			(document.activeElement === first || document.activeElement === dialog)
		) {
			event.preventDefault();
			last?.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}
</script>

<dialog
	bind:this={dialog}
	tabindex="-1"
	aria-labelledby="reminder-confirm-title"
	aria-describedby="reminder-confirm-description"
	aria-busy={busy}
	oncancel={cancel}
	onkeydown={containFocus}
>
	<header>
		<h2 id="reminder-confirm-title">알림 규칙 변경 확인</h2>
		<p id="reminder-confirm-description">{description}</p>
	</header>
	<p role="status">
		{busy
			? '요청 중입니다. 완료될 때까지 기다려 주세요.'
			: '확인하면 서비스 공통 알림 규칙에 반영됩니다.'}
	</p>
	<footer>
		<button bind:this={cancelButton} type="button" disabled={busy} onclick={oncancel}>취소</button
		><button class="confirm" type="button" disabled={busy} onclick={onconfirm}
			>{busy ? '요청 중…' : '변경 확인'}</button
		>
	</footer>
</dialog>

<style>
	dialog {
		width: min(460px, calc(100% - 40px));
		max-height: calc(100dvh - 40px);
		padding: 0;
		overflow: auto;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		color: var(--foreground);
		box-shadow: 0 18px 60px rgb(0 0 0 / 0.2);
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.46);
	}
	header {
		padding: 18px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	p {
		margin: 6px 0 0;
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		line-height: 1.55;
		overflow-wrap: anywhere;
	}
	dialog > p {
		padding: 14px 18px 0;
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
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
	button:disabled {
		opacity: 0.65;
		cursor: default;
	}
	.confirm {
		background: var(--primary);
		border-color: var(--primary);
		color: var(--primary-foreground);
	}
</style>
