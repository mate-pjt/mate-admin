import { getJson } from '$lib/api/http-client';
import type {
	CollectionRunDetail,
	CollectionRunPage,
	CollectionRunStatus,
	ProcessingJobPage,
	ProcessingJobStatus
} from '../domain/collection-run';
import {
	toCollectionRunDetail,
	toCollectionRunPage,
	toProcessingJobPage,
	type CollectionRunDetailDto,
	type CollectionRunListDto,
	type ProcessingJobListDto
} from './collection-run-mapper';

type Fetch = typeof fetch;

const COLLECTION_RUNS_PATH = '/v1/admin/nara/collection-runs';

export interface CollectionRunListQuery {
	page?: number;
	size?: number;
	status?: CollectionRunStatus;
}

export interface ProcessingJobListQuery {
	page?: number;
	size?: number;
	status?: ProcessingJobStatus;
}

export async function getCollectionRuns(
	fetcher: Fetch,
	query: CollectionRunListQuery = {}
): Promise<CollectionRunPage> {
	const searchParams = new URLSearchParams();
	searchParams.set('page', String(query.page ?? 0));
	searchParams.set('size', String(query.size ?? 20));

	if (query.status) {
		searchParams.set('status', query.status);
	}

	const dto = await getJson<CollectionRunListDto>(fetcher, COLLECTION_RUNS_PATH, searchParams);
	return toCollectionRunPage(dto);
}

export async function getCollectionRun(
	fetcher: Fetch,
	collectionRunId: string
): Promise<CollectionRunDetail> {
	const dto = await getJson<CollectionRunDetailDto>(
		fetcher,
		`${COLLECTION_RUNS_PATH}/${encodeURIComponent(collectionRunId)}`
	);
	return toCollectionRunDetail(dto);
}

export async function getCollectionRunJobs(
	fetcher: Fetch,
	collectionRunId: string,
	query: ProcessingJobListQuery = {}
): Promise<ProcessingJobPage> {
	const searchParams = new URLSearchParams();
	searchParams.set('page', String(query.page ?? 0));
	searchParams.set('size', String(query.size ?? 20));

	if (query.status) {
		searchParams.set('status', query.status);
	}

	const dto = await getJson<ProcessingJobListDto>(
		fetcher,
		`${COLLECTION_RUNS_PATH}/${encodeURIComponent(collectionRunId)}/jobs`,
		searchParams
	);
	return toProcessingJobPage(dto);
}
