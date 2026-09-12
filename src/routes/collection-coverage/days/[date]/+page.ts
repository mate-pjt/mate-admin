import { getCoverageDay } from '$lib/features/collection-coverage/api/collection-coverage-api';
import { toCoverageReadError } from '$lib/features/collection-coverage/domain/collection-coverage-error';
import { coverageDayNavigation } from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
import type { CoverageUrlQuery } from '$lib/features/collection-coverage/domain/collection-coverage-query';
import type { PageLoad } from './$types';

/** 실제 날짜 path와 업무만 조회하고 돌아갈 범위는 URL에 보존한다. 오래된 탐색 반영은 SvelteKit이 제어한다. */
export const load: PageLoad = async ({ fetch, params, url }) => {
	let query: CoverageUrlQuery | null = null;
	try {
		query = coverageDayNavigation(params.date, url.searchParams);
		return {
			date: params.date,
			query,
			coverage: await getCoverageDay(fetch, {
				date: params.date,
				businessType: query.businessType
			}),
			loadError: null
		};
	} catch (error) {
		return { date: params.date, query, coverage: null, loadError: toCoverageReadError(error) };
	}
};
