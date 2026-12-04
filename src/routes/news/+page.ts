import { toLoadError } from '$lib/api/load-error';
import { getAdminNewsList } from '$lib/features/news/api/news-api';
import { parseNewsFilters } from '$lib/features/news/domain/news';
import { parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

/** URL의 상태·분류·페이지 조건으로 메이트 소식 전체(초안 포함)를 최근 수정 순으로 조회한다. */
export const load: PageLoad = async ({ fetch, url }) => {
	const query = {
		...parseNewsFilters(url.searchParams),
		page: parsePageIndex(url.searchParams.get('page')),
		size: 20
	};
	try {
		return { query, page: await getAdminNewsList(fetch, query), loadError: null };
	} catch (error) {
		return { query, page: null, loadError: toLoadError(error) };
	}
};
