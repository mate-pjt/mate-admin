import { toLoadError } from '$lib/api/load-error';
import { getCollectionRuns } from '$lib/features/collection-runs/api/collection-run-api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	try {
		const collectionRuns = await getCollectionRuns(fetch, { size: 6 });
		return { collectionRuns, loadError: null };
	} catch (error) {
		return { collectionRuns: null, loadError: toLoadError(error) };
	}
};
