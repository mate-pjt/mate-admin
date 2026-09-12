import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { getCoverageRange } from '$lib/features/collection-coverage/api/collection-coverage-api';
import { toCoverageReadError } from '$lib/features/collection-coverage/domain/collection-coverage-error';
import {
	currentKstMonth,
	hasCoverageSelection
} from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
import {
	parseCoverageUrlQuery,
	serializeCoverageUrlQuery,
	type CoverageUrlQuery
} from '$lib/features/collection-coverage/domain/collection-coverage-query';
import type { PageLoad } from './$types';

/** 최초 선택만 KST 월 URL로 고정하고, 명시 조건은 검증 후 실제 API로 조회한다. */
export const load: PageLoad = async ({ fetch, url }) => {
	if (!hasCoverageSelection(url.searchParams))
		redirect(
			307,
			`${resolve('/collection-coverage')}?${serializeCoverageUrlQuery(currentKstMonth(new Date()))}`
		);
	let query: CoverageUrlQuery | null = null;
	try {
		query = parseCoverageUrlQuery(url.searchParams);
		return { query, coverage: await getCoverageRange(fetch, query), loadError: null };
	} catch (error) {
		return { query, coverage: null, loadError: toCoverageReadError(error) };
	}
};
