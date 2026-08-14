import { toLoadError } from '$lib/api/load-error';
import { getAValueReviewTargets } from '$lib/features/a-value-reviews/api/a-value-review-api';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const page = parsePageIndex(url.searchParams.get('page'));
	try {
		const pagination = paginateItems(await getAValueReviewTargets(fetch), page);
		return { targets: pagination.items, pagination, loadError: null };
	} catch (error) {
		return { targets: null, pagination: null, loadError: toLoadError(error) };
	}
};
