<script lang="ts">
	import type { CoverageContext } from '../domain/collection-coverage';
	import { formatCoverageInstant } from '../domain/collection-coverage-presentation';
	let { context }: { context: CoverageContext } = $props();
</script>

<aside aria-label="현황 기준과 운영 설정">
	<p>
		서버 기준 시각: <time datetime={context.asOf}>{formatCoverageInstant(context.asOf)} KST</time>
	</p>
	<p>
		운영 관리 설정: {context.operationalConfigured ? '설정됨' : '미설정'} · 자동 복구: {context.autoRecoveryConfigured
			? '설정됨'
			: '비활성'} · 유예: {context.graceSeconds === null
			? '미확인'
			: `${context.graceSeconds.toLocaleString('ko-KR')}초`}
	</p>
	{#if !context.operationalConfigured}<p>
			운영 관리 시작이 설정되지 않았습니다. 저장된 관리 범위와 인증은 별도로 확인하세요.
		</p>{/if}
	<p>설정 여부는 실행 권한이 아닙니다. 검증 근거 부족은 실제 공고 유실을 뜻하지 않습니다.</p>
</aside>

<style>
	aside {
		margin-block: 16px;
		padding: 14px 16px;
		border-left: 3px solid var(--primary-400);
		background: var(--grayscale-50);
		border-radius: 4px;
	}
	p {
		margin: 4px 0;
		font-size: var(--font-size-caption);
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
</style>
