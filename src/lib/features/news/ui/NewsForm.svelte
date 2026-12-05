<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		newsCategories,
		newsCategoryLabel,
		newsTextLength,
		validateNewsContent,
		type NewsContent
	} from '../domain/news';

	let {
		content = $bindable(),
		submitLabel,
		pending,
		saving,
		error,
		onsubmit,
		children
	}: {
		content: NewsContent;
		submitLabel: string;
		pending: boolean;
		/** 저장 요청 중인지. 생략하면 pending과 같다(발행·게시 중단 중에는 문구를 바꾸지 않도록 따로 받는다). */
		saving?: boolean;
		error?: string | null;
		onsubmit: () => void;
		children?: Snippet;
	} = $props();

	let submitted = $state(false);
	const errors = $derived(submitted ? validateNewsContent(content) : {});

	/** 첫 저장 시도부터 입력 규칙 오류를 보여 주고, 규칙에 맞을 때만 저장을 요청한다. */
	function submit(event: SubmitEvent) {
		event.preventDefault();
		submitted = true;
		if (!pending && Object.keys(validateNewsContent(content)).length === 0) onsubmit();
	}
</script>

<form class="news-form" novalidate onsubmit={submit}>
	<label>
		<span>분류</span>
		<select bind:value={content.category} disabled={pending}>
			{#each newsCategories as category (category)}
				<option value={category}>{newsCategoryLabel[category]}</option>
			{/each}
		</select>
	</label>
	<label>
		<span>제목 <small>{newsTextLength(content.title)}/300</small></span>
		<input bind:value={content.title} disabled={pending} aria-invalid={Boolean(errors.title)} />
		{#if errors.title}<small class="field-error">{errors.title}</small>{/if}
	</label>
	<label>
		<span>한 줄 요약 <small>{newsTextLength(content.summary)}/200</small></span>
		<input bind:value={content.summary} disabled={pending} aria-invalid={Boolean(errors.summary)} />
		{#if errors.summary}<small class="field-error">{errors.summary}</small>{/if}
	</label>
	<label>
		<span>본문 <small>{newsTextLength(content.body).toLocaleString('ko-KR')}/20,000</small></span>
		<textarea
			rows="16"
			bind:value={content.body}
			disabled={pending}
			aria-invalid={Boolean(errors.body)}
			placeholder="CommonMark 마크다운 원문으로 저장합니다."></textarea>
		{#if errors.body}<small class="field-error">{errors.body}</small>{/if}
	</label>
	{#if error}<p class="form-error" role="alert">{error}</p>{/if}
	<footer>
		{@render children?.()}
		<button class="primary" type="submit" disabled={pending}
			>{(saving ?? pending) ? '저장 중…' : submitLabel}</button
		>
	</footer>
</form>

<style>
	.news-form {
		display: grid;
		gap: 16px;
		margin-top: 24px;
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	label {
		display: grid;
		gap: 6px;
	}
	label > span {
		display: flex;
		justify-content: space-between;
		font-weight: var(--font-weight-semibold);
	}
	small {
		color: var(--muted);
		font-weight: normal;
	}
	input,
	select,
	textarea {
		padding: 8px 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		font: inherit;
	}
	select {
		max-width: 200px;
	}
	textarea {
		font-family: monospace;
	}
	[aria-invalid='true'] {
		border-color: var(--danger);
	}
	.field-error,
	.form-error {
		margin: 0;
		color: var(--danger);
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
	footer :global(button) {
		padding: 8px 14px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
		font-weight: var(--font-weight-semibold);
	}
	footer :global(button:disabled) {
		opacity: 0.65;
	}
	footer .primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
</style>
