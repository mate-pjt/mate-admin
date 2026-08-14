import { licenseMappingCandidates } from '$lib/features/license-mappings/mock/license-mapping-mock';
import { paginateItems, parsePageIndex } from '$lib/ui/pagination/paginate';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const status = url.searchParams.get('status') ?? 'NEEDS_REVIEW';
	const reason = url.searchParams.get('reason') ?? '';
	const keyword = (url.searchParams.get('keyword') ?? '').trim().toLowerCase();
	const page = parsePageIndex(url.searchParams.get('page'));
	const filtered = licenseMappingCandidates.filter(
		(item) =>
			(!status || item.status === status) &&
			(!reason || item.reason === reason) &&
			(!keyword ||
				`${item.rawName} ${item.sourceNoticeNo} ${item.candidates.map((candidate) => candidate.name).join(' ')}`
					.toLowerCase()
					.includes(keyword))
	);
	const pagination = paginateItems(filtered, page);
	return {
		candidates: pagination.items,
		pagination,
		query: { status, reason, keyword, page: pagination.page }
	};
};
