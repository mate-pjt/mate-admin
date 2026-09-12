import { getRangeRequestDetail } from '$lib/features/range-collections/api/range-collection-api';
import { parseRangeDetailQuery } from '$lib/features/range-collections/domain/range-collection-query';
import { readRangeOnce } from '$lib/features/range-collections/domain/range-collection-read-state';
import type { PageLoad } from './$types';

/** 실제 요청 ID와 독립 페이지를 한 번 조회한다. 탐색 token이 오래된 결과를 버리며 HTTP 취소는 보장하지 않는다. */
export const load: PageLoad = async ({ fetch, params, url }) => ({
	requestId: params.requestId,
	result: await readRangeOnce(() =>
		getRangeRequestDetail(fetch, params.requestId, parseRangeDetailQuery(url.searchParams))
	)
});
