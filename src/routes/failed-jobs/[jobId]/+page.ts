import { toLoadError } from '$lib/api/load-error';
import {
	getFailedJob,
	getItemFailures,
	getJobAuditEvents
} from '$lib/features/job-reprocessing/api/job-reprocessing-api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params, url }) => {
	const parsed = Number.parseInt(url.searchParams.get('failurePage') ?? '0', 10);
	const failurePage = Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
	try {
		const job = await getFailedJob(fetch, params.jobId);
		const [failures, auditEvents] = await Promise.all([
			getItemFailures(fetch, params.jobId, failurePage),
			getJobAuditEvents(fetch, params.jobId)
		]);
		return { job, failures, auditEvents, loadError: null };
	} catch (error) {
		return {
			job: null,
			failures: null,
			auditEvents: null,
			loadError: toLoadError(error, {
				notFound: {
					title: '처리 Job을 찾을 수 없습니다.',
					description: '삭제되었거나 잘못된 Job ID입니다.'
				}
			})
		};
	}
};
