import { toLoadError } from '$lib/api/load-error';
import {
	getAuditEvents,
	type AuditEventQuery
} from '$lib/features/job-reprocessing/api/job-reprocessing-api';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
	const parsed = Number.parseInt(url.searchParams.get('page') ?? '0', 10);
	const page = Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
	const resultValue = url.searchParams.get('result');
	const result =
		resultValue === 'SUCCEEDED' || resultValue === 'FAILED' || resultValue === 'DUPLICATE'
			? resultValue
			: undefined;
	const query: AuditEventQuery = {
		page,
		action: url.searchParams.get('action')?.trim() || undefined,
		targetType: url.searchParams.get('targetType')?.trim() || undefined,
		result
	};
	try {
		return { query, events: await getAuditEvents(fetch, query), loadError: null };
	} catch (error) {
		return { query, events: null, loadError: toLoadError(error) };
	}
};
