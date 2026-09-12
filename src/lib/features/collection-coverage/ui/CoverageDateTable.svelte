<script lang="ts">
	import { resolve } from '$app/paths';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { CoverageRange } from '../domain/collection-coverage';
	import {
		formatCoverageSeconds,
		listCoverageBadge
	} from '../domain/collection-coverage-presentation';
	import {
		serializeCoverageUrlQuery,
		type CoverageUrlQuery
	} from '../domain/collection-coverage-query';
	let { coverage, query }: { coverage: CoverageRange; query: CoverageUrlQuery } = $props();
	/** 실제 날짜와 현재 조회 조건만 링크에 담으며 가상 실행 상세를 만들지 않는다. */
	function dayLink(date: string): `/collection-coverage/days/${string}` {
		const params = serializeCoverageUrlQuery({
			startDate: query.startDate,
			endDate: query.endDate,
			businessType: query.businessType
		});
		return `/collection-coverage/days/${date}?${params}`;
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (가로로 긴 표 영역에 키보드로 진입해 좌우 스크롤할 수 있어야 한다.) -->
<div class="table-scroll" role="region" aria-label="날짜별 현황 표" tabindex="0">
	<table>
		<caption>시간은 선택 그룹별 합계입니다. 하루의 길이 또는 고유 공고 수가 아닙니다.</caption>
		<thead
			><tr
				><th scope="col">날짜 (KST)</th><th scope="col">공고 목록</th><th scope="col">관리 시간</th
				><th scope="col">확인 대상</th><th scope="col">완료 근거</th><th scope="col">근거 부족</th
				><th scope="col">진행 실행</th><th scope="col">상세 확보</th></tr
			></thead
		>
		<tbody
			>{#each coverage.days.toSorted((a, b) => a.date.localeCompare(b.date)) as day (day.date)}
				{@const badge = listCoverageBadge(
					day.listCoverage.operation,
					day.listCoverage.coverageStatus
				)}
				<tr
					><th scope="row"><a href={resolve(dayLink(day.date))}>{day.date}</a></th><td
						><StatusBadge {...badge} /></td
					><td>{formatCoverageSeconds(day.listCoverage.managedDurationSeconds)}</td><td
						>{formatCoverageSeconds(day.listCoverage.eligibleDurationSeconds)}</td
					><td>{formatCoverageSeconds(day.listCoverage.coveredDurationSeconds)}</td><td
						>{formatCoverageSeconds(day.listCoverage.missingDurationSeconds)}</td
					><td>{day.listCoverage.activeAttemptCount.toLocaleString('ko-KR')}개</td><td
						>{day.detailAcquisition.status.kind === 'known' ? '미확인' : '알 수 없음'}</td
					></tr
				>
			{/each}</tbody
		>
	</table>
</div>

<style>
	.table-scroll {
		overflow-x: auto;
		max-width: 100%;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		text-align: left;
	}
	caption {
		text-align: left;
		padding: 16px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	th,
	td {
		padding: 12px 16px;
		border-top: 1px solid var(--border);
		white-space: nowrap;
		font-size: var(--font-size-caption);
	}
	thead {
		background: var(--grayscale-50);
	}
	a {
		color: var(--primary-700);
		text-decoration: underline;
	}
</style>
