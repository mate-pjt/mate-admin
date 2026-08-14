import { toLoadError } from '$lib/api/load-error';
import { getRegionMappings } from '$lib/features/region-mappings/api/region-mapping-api';
import { parseRegionMappingQuery } from '$lib/features/region-mappings/domain/region-mapping-query';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const query = parseRegionMappingQuery(url.searchParams);
	if (query.view === 'OVERVIEW') {
		return { query, mappings: null, loadError: null, apiPending: false };
	}

	if (query.view !== 'REVIEW') {
		return { query, mappings: null, loadError: null, apiPending: true };
	}

	try {
		return {
			query,
			mappings: await getRegionMappings(fetch, query.page),
			loadError: null,
			apiPending: false
		};
	} catch (error) {
		return { query, mappings: null, loadError: toLoadError(error), apiPending: false };
	}
};
