import { toLoadError } from '$lib/api/load-error';
import { getCollectionRuns } from '$lib/features/collection-runs/api/collection-run-api';
import { parseCollectionRunListQuery } from '$lib/features/collection-runs/domain/collection-run-query';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const query = parseCollectionRunListQuery(url.searchParams);

	try {
		const collectionRuns = await getCollectionRuns(fetch, { ...query, size: 20 });
		return { collectionRuns, query, loadError: null };
	} catch (error) {
		return { collectionRuns: null, query, loadError: toLoadError(error) };
	}
};
