import { toLoadError } from '$lib/api/load-error';
import {
	getCollectionRun,
	getCollectionRunJobs
} from '$lib/features/collection-runs/api/collection-run-api';
import { parseProcessingJobListQuery } from '$lib/features/collection-runs/domain/collection-run-query';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params, url }) => {
	const jobQuery = parseProcessingJobListQuery(url.searchParams);
	const [collectionRunResult, jobsResult] = await Promise.allSettled([
		getCollectionRun(fetch, params.runId),
		getCollectionRunJobs(fetch, params.runId, { ...jobQuery, size: 20 })
	]);

	if (collectionRunResult.status === 'rejected') {
		return {
			collectionRun: null,
			jobs: null,
			jobQuery,
			jobsLoadError: null,
			loadError: toLoadError(collectionRunResult.reason, {
				notFound: {
					title: '수집 실행을 찾을 수 없습니다.',
					description: '삭제되었거나 존재하지 않는 수집 실행입니다.'
				}
			})
		};
	}

	if (jobsResult.status === 'rejected') {
		return {
			collectionRun: collectionRunResult.value,
			jobs: null,
			jobQuery,
			jobsLoadError: toLoadError(jobsResult.reason),
			loadError: null
		};
	}

	return {
		collectionRun: collectionRunResult.value,
		jobs: jobsResult.value,
		jobQuery,
		jobsLoadError: null,
		loadError: null
	};
};
