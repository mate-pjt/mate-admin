import { toLoadError } from '$lib/api/load-error';
import { getAdminBidNotices } from '$lib/features/bid-notices/api/admin-bid-notice-api';
import { parseBidNoticeQuery } from '$lib/features/bid-notices/domain/bid-notice-query';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const query = parseBidNoticeQuery(url.searchParams);
	const shared = {
		query,
		currentSearch: url.search
	};

	try {
		return {
			...shared,
			notices: await getAdminBidNotices(fetch, query),
			loadError: null
		};
	} catch (error) {
		return {
			...shared,
			notices: null,
			loadError: toLoadError(error)
		};
	}
};
