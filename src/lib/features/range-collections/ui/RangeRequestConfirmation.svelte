<script lang="ts">
	import { tick } from 'svelte';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	let {
		open,
		description,
		confirming,
		onconfirm,
		oncancel
	}: {
		open: boolean;
		description: string;
		confirming: boolean;
		onconfirm: () => void;
		oncancel: () => void;
	} = $props();
	let host: HTMLDivElement;
	/** feature 안의 대화상자에 Tab 초점을 가두고 닫힐 때 원래 확인 버튼으로 돌려준다. */
	$effect(() => {
		if (!open) return;
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		let live = true;
		void tick().then(() => {
			if (!live) return;
			const dialog = host.querySelector<HTMLElement>('[role="dialog"]');
			dialog?.setAttribute('tabindex', '-1');
		});
		return () => {
			live = false;
			if (previous?.isConnected) previous.focus();
		};
	});
	/** 모든 버튼이 전송 중 비활성이어도 초점을 대화상자 밖으로 보내지 않는다. */
	function trap(event: KeyboardEvent) {
		if (!open || event.key !== 'Tab') return;
		const dialog = host.querySelector<HTMLElement>('[role="dialog"]');
		if (!dialog) return;
		const buttons = [
			...dialog.querySelectorAll<HTMLElement>(
				'button:not(:disabled), [href], input:not(:disabled), [tabindex="0"]'
			)
		];
		const first = buttons[0];
		const last = buttons.at(-1);
		if (!first || !last) {
			event.preventDefault();
			dialog.focus();
			return;
		}
		if (!dialog.contains(document.activeElement)) {
			event.preventDefault();
			first.focus();
		} else if (
			event.shiftKey &&
			(document.activeElement === first || document.activeElement === dialog)
		) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}
</script>

<svelte:window onkeydown={trap} />
<div bind:this={host} class="range-confirmation">
	<ConfirmDialog
		{open}
		title="이 계획으로 접수할까요?"
		{description}
		confirmLabel="확인 후 접수"
		{confirming}
		{onconfirm}
		{oncancel}
	/>
</div>

<style>
	.range-confirmation :global(button) {
		min-width: 44px;
		min-height: 44px;
	}
	.range-confirmation :global(.dialog) {
		max-height: calc(100dvh - 32px);
		overflow-y: auto;
	}
	.range-confirmation :global(p) {
		overflow-wrap: anywhere;
	}
</style>
