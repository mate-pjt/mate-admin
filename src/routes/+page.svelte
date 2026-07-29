<script lang="ts">
	import { resolve } from '$app/paths';
	import { apiBasePath } from '$lib/app/config/public-config';

	const metrics = [
		{ label: '수집 실행', value: '--', caption: '연결 대기' },
		{ label: '처리 중인 작업', value: '--', caption: '연결 대기' },
		{ label: '확인 필요', value: '--', caption: '연결 대기' }
	];
</script>

<div class="app-shell">
	<aside class="sidebar">
		<div class="brand">
			<span class="brand-mark" aria-hidden="true">M</span>
			<div>
				<strong>Mate</strong>
				<span>Admin</span>
			</div>
		</div>

		<nav aria-label="관리자 메뉴">
			<a class="nav-item active" href={resolve('/')} aria-current="page">시스템 개요</a>
		</nav>

		<div class="sidebar-status">
			<span class="status-dot" aria-hidden="true"></span>
			<span>관리자 기반 준비됨</span>
		</div>
	</aside>

	<main>
		<header class="page-header">
			<div>
				<p class="eyebrow">운영 콘솔</p>
				<h1>시스템 개요</h1>
			</div>
			<span class="environment-badge">API {apiBasePath}</span>
		</header>

		<section class="metrics" aria-label="운영 지표">
			{#each metrics as metric (metric.label)}
				<article class="metric">
					<span>{metric.label}</span>
					<strong>{metric.value}</strong>
					<small>{metric.caption}</small>
				</article>
			{/each}
		</section>

		<section class="data-panel" aria-labelledby="recent-runs-title">
			<div class="panel-header">
				<div>
					<h2 id="recent-runs-title">최근 수집 실행</h2>
					<p>Backend 관리자 API 연결 후 운영 데이터가 표시됩니다.</p>
				</div>
				<span class="status-badge">연결 전</span>
			</div>

			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th>실행 ID</th>
							<th>작업</th>
							<th>상태</th>
							<th>시작 시각</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td colspan="4" class="empty-state">표시할 수집 실행이 없습니다.</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>
	</main>
</div>
