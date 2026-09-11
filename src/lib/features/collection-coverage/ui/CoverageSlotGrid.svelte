<script lang="ts">
	import type { CoverageSlot } from '../domain/collection-coverage';
	import { coverageSlotLabel, coverageSlotBadge } from '../domain/collection-coverage-presentation';
	let {
		slots,
		selectedIndex,
		onselect
	}: { slots: CoverageSlot[]; selectedIndex: number; onselect: (index: number) => void } = $props();
	let grid: HTMLDivElement;
	/** 좌우는 한 칸, 상하는 현재 화면의 한 행을 이동하며 선택된 버튼에 focus를 유지한다. */
	function move(event: KeyboardEvent, index: number) {
		const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
		const target =
			event.key === 'ArrowDown'
				? Math.min(slots.length - 1, index + columns)
				: event.key === 'ArrowUp'
					? Math.max(0, index - columns)
					: event.key === 'ArrowRight'
						? Math.min(slots.length - 1, index + 1)
						: event.key === 'ArrowLeft'
							? Math.max(0, index - 1)
							: event.key === 'Home'
								? 0
								: event.key === 'End'
									? slots.length - 1
									: null;
		if (target === null) return;
		event.preventDefault();
		onselect(target);
		grid.querySelectorAll<HTMLButtonElement>('button')[target]?.focus();
	}
</script>

<section aria-labelledby="coverage-slots-title">
	<h2 id="coverage-slots-title">30분 표시 칸</h2>
	<p>
		48칸은 하루의 표시 단위이며 48개의 실행을 뜻하지 않습니다. 칸을 선택하면 실제 그룹별 근거가
		나옵니다. 대상분 완료는 확인 대상 부분의 검증 완료이며, 미래·유예·일부 관리가 포함되면 30분
		전체의 완료를 뜻하지 않습니다.
	</p>
	<div class="grid" bind:this={grid} role="group" aria-label="하루 48개 시간 칸">
		{#each slots as slot, index (slot.windowStart)}
			{@const badge = coverageSlotBadge(slot.listCoverage)}
			{@const range = coverageSlotLabel(slot.windowStart, slot.windowEndExclusive)}
			<button
				type="button"
				data-tone={badge.tone}
				aria-label={`${range} KST · ${badge.label}`}
				aria-pressed={selectedIndex === index}
				aria-controls="coverage-selected-slot"
				onclick={() => onselect(index)}
				onkeydown={(event) => move(event, index)}
				><span class="wide-label" aria-hidden="true">{range}</span><span
					class="wide-label"
					aria-hidden="true">{badge.label}</span
				><span class="compact-label" aria-hidden="true">{range.split('–')[0]}</span><span
					class="compact-label"
					aria-hidden="true">{badge.compactLabel}</span
				>{#if badge.compactContext}<span class="compact-label" aria-hidden="true"
						>{badge.compactContext}</span
					>{/if}</button
			>
		{/each}
	</div>
</section>

<style>
	h2 {
		margin: 24px 0 8px;
		font-size: var(--font-size-heading-9);
	}
	p {
		color: var(--muted);
		font-size: var(--font-size-caption);
		line-height: 1.6;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
		gap: 8px;
	}
	button {
		display: grid;
		gap: 5px;
		min-height: 68px;
		padding: 10px;
		border: 1px solid var(--border);
		border-radius: 6px;
		text-align: left;
		background: var(--surface);
		color: var(--foreground);
		cursor: pointer;
		font-size: var(--font-size-caption);
	}
	button[data-tone='success'] {
		background: #edf9f0;
	}
	button[data-tone='warning'] {
		background: #fff7e8;
	}
	button[aria-pressed='true'] {
		outline: 2px solid var(--primary-700);
		outline-offset: 1px;
	}
	button:focus-visible {
		outline: 3px solid var(--foreground);
		outline-offset: 2px;
	}
	.compact-label {
		display: none;
	}
	@media (max-width: 560px) {
		.grid {
			grid-template-columns: repeat(6, minmax(44px, 1fr));
			gap: 4px;
		}
		button {
			min-width: 44px;
			min-height: 56px;
			padding: 6px 2px;
			gap: 3px;
			text-align: center;
			align-content: center;
			font-size: 12px;
			line-height: 1.25;
		}
		.wide-label {
			display: none;
		}
		.compact-label {
			display: block;
		}
	}
	@media (max-width: 359px) {
		.grid {
			grid-template-columns: repeat(4, minmax(44px, 1fr));
		}
	}
</style>
