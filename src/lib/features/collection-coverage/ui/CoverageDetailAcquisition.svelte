<script lang="ts">
	import type { CoverageDetail } from '../domain/collection-coverage';
	let { detail }: { detail: CoverageDetail } = $props();
</script>

<section aria-label="상세 확보 상태">
	<h3>상세 확보</h3>
	<p>{detail.status.kind === 'known' ? '미확인' : '알 수 없는 상세 상태'}</p>
	<p>면허 · 참가 지역 · 기초금액 · A값 · 개찰·낙찰은 공고 목록의 검증 완료와 별개입니다.</p>
	{#if detail.counts === null}<p>
			확인된 집계 없음 — 0건, 미공개 또는 해당 없음으로 판단하지 않습니다.
		</p>
	{:else}<dl>
			{#each Object.entries(detail.counts) as [name, count] (name)}<dt>{name}</dt>
				<dd>{count.toLocaleString('ko-KR')}건</dd>{/each}
		</dl>{/if}
</section>

<style>
	section {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
		background: var(--surface);
	}
	h3 {
		margin: 0 0 8px;
		font-size: var(--font-size-body);
	}
	p,
	dl {
		margin: 6px 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
		line-height: 1.6;
	}
	dl {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 6px;
	}
	dt {
		overflow-wrap: anywhere;
	}
	dd {
		margin: 0;
	}
</style>
