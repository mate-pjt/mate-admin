import { getJson } from '$lib/api/http-client';
import {
	serializeCoverageUrlQuery,
	validateCoverageRangeQuery,
	type CoverageDayQuery,
	type CoverageRangeQuery
} from '../domain/collection-coverage-query';
import { parseCoverageDay, parseCoverageRange } from './collection-coverage-parser';
import { toCoverageDay, toCoverageRange } from './collection-coverage-mapper';

const COVERAGE_PATH = '/v1/admin/nara/collection-coverage';

/** 선택 날짜·업무를 공용 세션 조회로 보내고 검증한 실제 일별 현황만 반환한다. */
export async function getCoverageRange(fetcher: typeof fetch, query: CoverageRangeQuery) {
	const selection = {
		startDate: query.startDate,
		endDate: query.endDate,
		businessType: query.businessType
	};
	const params = serializeCoverageUrlQuery(selection);
	return toCoverageRange(
		parseCoverageRange(await getJson<unknown>(fetcher, COVERAGE_PATH, params), selection)
	);
}

/** 하루의 실제 근거와 48개 표시 칸을 조회한다. 재수집·인증 우회·성공 fallback은 수행하지 않는다. */
export async function getCoverageDay(fetcher: typeof fetch, query: CoverageDayQuery) {
	const range = { startDate: query.date, endDate: query.date, businessType: query.businessType };
	validateCoverageRangeQuery(range);
	const params = new URLSearchParams();
	if (query.businessType !== undefined) params.set('businessType', query.businessType);
	return toCoverageDay(
		parseCoverageDay(
			await getJson<unknown>(
				fetcher,
				`${COVERAGE_PATH}/days/${encodeURIComponent(query.date)}`,
				params
			),
			range
		)
	);
}
