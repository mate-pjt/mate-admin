<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	let environment = $state('PRODUCTION');
	const policies = [
		{
			group: '수집 일정',
			name: '공고 증분 수집',
			value: '매 10분',
			source: 'Airflow DAG',
			status: 'ACTIVE'
		},
		{
			group: '수집 일정',
			name: '기초금액 보강',
			value: '매 5분',
			source: 'Airflow DAG',
			status: 'ACTIVE'
		},
		{
			group: '재시도',
			name: '처리 Job 최대 시도',
			value: '5회',
			source: 'Backend 설정',
			status: 'ACTIVE'
		},
		{
			group: '재시도',
			name: '지수 백오프',
			value: '1m · 5m · 15m · 30m',
			source: 'Backend 설정',
			status: 'ACTIVE'
		},
		{ group: '품질', name: '보강 지연 경고', value: '30분', source: '품질 규칙', status: 'DRAFT' },
		{
			group: '보안',
			name: '관리자 세션 만료',
			value: '8시간',
			source: '인증 서버',
			status: 'REQUIRED'
		}
	];
</script>

<PageHeader
	eyebrow="관리"
	title="운영 정책"
	description="수집 일정, 재시도, 품질 임계값과 보안 정책의 현재 적용값을 한곳에서 확인합니다."
	>{#snippet actions()}<label class="environment"
			><span>환경</span><select bind:value={environment}
				><option value="PRODUCTION">운영</option><option value="STAGING">스테이징</option><option
					value="LOCAL">로컬</option
				></select
			></label
		>{/snippet}</PageHeader
>
<aside class="notice">
	<strong
		><a href={resolve('/operation-policies/deadline-reminders')}>마감 사전 알림 간격 관리 →</a
		></strong
	>
	<span
		>현재 연결된 Backend의 서비스 공통 규칙을 직접 변경합니다. 위 환경 선택과 아래 예시 정책의 적용
		환경을 사용하지 않습니다.</span
	>
</aside>
<aside class="notice">
	<strong>읽기 전용 기준 화면</strong><span
		>설정의 실제 원본은 Airflow·Backend·인증 서버입니다. 이 화면에서 직접 값을 바꾸지 않고 변경
		요청과 적용 이력을 관리하는 방식이 안전합니다.</span
	>
</aside>
<section class="summary">
	<div>
		<span>선택 환경</span><strong
			>{environment === 'PRODUCTION'
				? '운영'
				: environment === 'STAGING'
					? '스테이징'
					: '로컬'}</strong
		><small>설정 묶음 v24</small>
	</div>
	<div><span>활성 정책</span><strong>18</strong><small>필수 4개 포함</small></div>
	<div><span>초안·차이</span><strong>2</strong><small>배포 전 확인</small></div>
	<div><span>마지막 동기화</span><strong>11:30</strong><small>2026.08.05</small></div>
</section>
<div class="grid">
	<section class="panel">
		<header>
			<div>
				<h2>적용 정책</h2>
				<p>실행 시스템별 원본 위치를 함께 표시합니다.</p>
			</div>
			<span>v24</span>
		</header>
		<div class="policy-list">
			{#each policies as policy (`${policy.group}-${policy.name}`)}<article>
					<div>
						<small>{policy.group}</small><strong>{policy.name}</strong><span>{policy.source}</span>
					</div>
					<b>{policy.value}</b><StatusBadge
						label={policy.status === 'ACTIVE'
							? '적용'
							: policy.status === 'DRAFT'
								? '초안'
								: '필수'}
						tone={policy.status === 'ACTIVE'
							? 'success'
							: policy.status === 'DRAFT'
								? 'warning'
								: 'info'}
						compact
					/>
				</article>{/each}
		</div>
	</section>
	<aside class="readiness">
		<h2>운영 준비 점검</h2>
		<ul>
			<li class="done"><strong>수집 스케줄</strong><span>원본 설정 확인됨</span></li>
			<li class="done"><strong>재시도 정책</strong><span>실패 Job별 적용</span></li>
			<li class="warn"><strong>관리자 인증</strong><span>운영 연동 필요</span></li>
			<li class="warn"><strong>감사 로그 보존</strong><span>DB 정책 결정 필요</span></li>
			<li class="warn"><strong>장애 알림</strong><span>채널 연결 필요</span></li>
		</ul>
	</aside>
</div>
<section class="change">
	<div>
		<h2>정책 변경 흐름</h2>
		<p>요청 → 승인 → 원본 시스템 반영 → 동기화 확인 → 감사 기록</p>
	</div>
	<button type="button" disabled>변경 요청 API 연결 전</button>
</section>

<style>
	.environment {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.environment span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	select {
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: white;
	}
	.notice {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-top: 24px;
		padding: 13px 15px;
		border: 1px solid var(--primary-300);
		border-radius: 8px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.summary {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 10px;
		margin: 16px 0;
	}
	.summary div {
		display: grid;
		gap: 5px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.summary span,
	.summary small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.summary strong {
		font-size: var(--font-size-heading-7);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
		gap: 12px;
	}
	.panel,
	.readiness,
	.change {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.panel > header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p,
	.change p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	header > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.policy-list article {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto 78px;
		align-items: center;
		gap: 16px;
		padding: 13px 16px;
		border-bottom: 1px solid var(--border);
	}
	.policy-list article > div {
		display: grid;
		gap: 3px;
	}
	.policy-list small,
	.policy-list span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.policy-list strong,
	.policy-list b {
		font-size: var(--font-size-body-sm);
	}
	.readiness {
		padding: 18px;
	}
	.readiness ul {
		display: grid;
		gap: 0;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}
	.readiness li {
		display: grid;
		gap: 3px;
		padding: 11px 0 11px 14px;
		border-bottom: 1px solid var(--border);
		border-left: 3px solid var(--grayscale-400);
	}
	.readiness li.done {
		border-left-color: var(--success);
	}
	.readiness li.warn {
		border-left-color: var(--warning);
	}
	.readiness li strong {
		font-size: var(--font-size-body-sm);
	}
	.readiness li span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.change {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 12px;
		padding: 16px;
	}
	.change button {
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--grayscale-100);
		color: var(--muted);
		font-size: var(--font-size-body-sm);
		font-weight: 600;
	}
	@media (max-width: 950px) {
		.grid {
			grid-template-columns: 1fr;
		}
		.summary {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 600px) {
		.notice,
		.change {
			align-items: flex-start;
			flex-direction: column;
		}
		.summary {
			grid-template-columns: 1fr;
		}
		.policy-list article {
			grid-template-columns: 1fr;
		}
	}
</style>
