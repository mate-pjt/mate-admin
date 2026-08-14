import { toLoadError } from '$lib/api/load-error';
import { getFailedJobs } from '$lib/features/job-reprocessing/api/job-reprocessing-api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const parsed = Number.parseInt(url.searchParams.get('page') ?? '0', 10);
	const page = Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
	try {
		return { jobs: await getFailedJobs(fetch, page), loadError: null };
	} catch (error) {
		return { jobs: null, loadError: toLoadError(error) };
	}
};
