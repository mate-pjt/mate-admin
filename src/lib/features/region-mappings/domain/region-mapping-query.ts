export type RegionMappingView = 'OVERVIEW' | 'CURRENT' | 'REVIEW' | 'ALL' | 'VERSIONS';

export interface RegionMappingQuery {
	view: RegionMappingView;
	page: number;
}

const VIEWS = ['OVERVIEW', 'CURRENT', 'REVIEW', 'ALL', 'VERSIONS'] as const;

export function parseRegionMappingQuery(searchParams: URLSearchParams): RegionMappingQuery {
	const rawView = searchParams.get('view');
	const rawPage = searchParams.get('page');

	return {
		view:
			rawView && VIEWS.includes(rawView as RegionMappingView)
				? (rawView as RegionMappingView)
				: 'OVERVIEW',
		page:
			rawPage && /^\d+$/.test(rawPage) && Number.isSafeInteger(Number(rawPage))
				? Number(rawPage)
				: 0
	};
}
