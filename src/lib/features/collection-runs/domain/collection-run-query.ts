import {
	collectionRunStatuses,
	processingJobStatuses,
	type CollectionRunStatus,
	type ProcessingJobStatus
} from './collection-run';

function parsePage(value: string | null): number {
	const page = Number(value);
	return Number.isInteger(page) && page >= 0 ? page : 0;
}

export function parseCollectionRunListQuery(searchParams: URLSearchParams): {
	page: number;
	status?: CollectionRunStatus;
} {
	const status = searchParams.get('status');

	return {
		page: parsePage(searchParams.get('page')),
		status: collectionRunStatuses.includes(status as CollectionRunStatus)
			? (status as CollectionRunStatus)
			: undefined
	};
}

export function parseProcessingJobListQuery(searchParams: URLSearchParams): {
	page: number;
	status?: ProcessingJobStatus;
} {
	const status = searchParams.get('jobStatus');

	return {
		page: parsePage(searchParams.get('jobPage')),
		status: processingJobStatuses.includes(status as ProcessingJobStatus)
			? (status as ProcessingJobStatus)
			: undefined
	};
}
