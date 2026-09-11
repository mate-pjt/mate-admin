<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { coverageBusinessLabels } from '../domain/collection-coverage-presentation';
	import type { CoverageRangeQuery } from '../domain/collection-coverage-query';
	let {
		query,
		busy = false,
		onsubmit
	}: {
		query: CoverageRangeQuery | null;
		busy?: boolean;
		onsubmit: (params: URLSearchParams) => void | Promise<void>;
	} = $props();
	/** 빈 업무는 전체 선택으로 생략하되 명시 날짜는 URL 검증 경계로 전달한다. */
	function submit(event: SubmitEvent) {
		event.preventDefault();
		const values = new FormData(event.currentTarget as HTMLFormElement);
		const params = new SvelteURLSearchParams({
			startDate: String(values.get('startDate')),
			endDate: String(values.get('endDate'))
		});
		const business = String(values.get('businessType') ?? '');
		if (business) params.set('businessType', business);
		void onsubmit(params);
	}
</script>

<form onsubmit={submit} aria-label="수집 범위 조회 조건">
	<label
		>시작 날짜 (KST)<input
			name="startDate"
			type="date"
			min="2000-01-01"
			max="9998-12-31"
			required
			value={query?.startDate ?? ''}
		/></label
	>
	<label
		>종료 날짜 (KST)<input
			name="endDate"
			type="date"
			min="2000-01-01"
			max="9998-12-31"
			required
			value={query?.endDate ?? ''}
		/></label
	>
	<label
		>업무<select name="businessType" value={query?.businessType ?? ''}
			><option value="">전체 업무</option
			>{#each Object.entries(coverageBusinessLabels) as [value, label] (value)}<option {value}
					>{label}</option
				>{/each}</select
		></label
	>
	<button type="submit" disabled={busy}>조회</button>
</form>

<style>
	form {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: end;
		padding: 16px;
		margin-block: 20px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	label {
		display: grid;
		gap: 6px;
		font-size: var(--font-size-caption);
	}
	input,
	select,
	button {
		min-height: 40px;
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 8px 12px;
		background: var(--surface);
		color: var(--foreground);
	}
	button {
		cursor: pointer;
		background: var(--primary-400);
		color: var(--primary-foreground);
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	@media (max-width: 560px) {
		label {
			flex: 1 1 100%;
			min-width: 0;
		}
		input,
		select {
			width: 100%;
			min-width: 0;
		}
	}
</style>
