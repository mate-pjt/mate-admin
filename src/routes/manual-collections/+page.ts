import { manualCollectionRequests } from '$lib/features/manual-collections/mock/manual-collection-mock';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const target = url.searchParams.get('target') ?? '';
	const status = url.searchParams.get('status') ?? '';
	const keyword = (url.searchParams.get('keyword') ?? '').trim().toLowerCase();
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = manualCollectionRequests.filter(
		(request) =>
			(!target || request.target === target) &&
			(!status || request.status === status) &&
			(!keyword ||
				`${request.id} ${request.targetLabel} ${request.requester} ${request.reason}`
					.toLowerCase()
					.includes(keyword))
	);
	const pagination = paginateItems(filtered, page);
	return {
		requests: pagination.items,
		pagination,
		query: { target, status, keyword, page: pagination.page }
	};
};
