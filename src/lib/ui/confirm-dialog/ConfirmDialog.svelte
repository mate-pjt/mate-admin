<script lang="ts">
	let {
		open,
		title,
		description,
		confirmLabel = '확인',
		confirming = false,
		onconfirm,
		oncancel
	}: {
		open: boolean;
		title: string;
		description: string;
		confirmLabel?: string;
		confirming?: boolean;
		onconfirm: () => void | Promise<void>;
		oncancel: () => void;
	} = $props();

	let confirmButton = $state<HTMLButtonElement>();

	$effect(() => {
		if (open) queueMicrotask(() => confirmButton?.focus());
	});

	function close() {
		if (!confirming) oncancel();
	}

	function handleBackdrop(event: MouseEvent) {
		if (event.target === event.currentTarget) close();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape' && !confirming) {
			event.preventDefault();
			oncancel();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div class="backdrop" role="presentation" onclick={handleBackdrop}>
		<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
			<header>
				<div>
					<h2 id="confirm-title">{title}</h2>
					<p>{description}</p>
				</div>
				<button class="close" type="button" aria-label="닫기" disabled={confirming} onclick={close}
					>×</button
				>
			</header>
			<footer>
				<button type="button" disabled={confirming} onclick={close}>취소</button>
				<button
					bind:this={confirmButton}
					class="confirm"
					type="button"
					disabled={confirming}
					onclick={onconfirm}>{confirming ? '요청 중…' : confirmLabel}</button
				>
			</footer>
		</div>
	</div>
{/if}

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
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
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
	}
	button {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		justify-content: center;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
		opacity: 0.65;
	}
	.close {
		min-width: 36px;
		padding: 0;
		font-size: 22px;
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		padding: 14px 18px;
	}
	.confirm {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
</style>
