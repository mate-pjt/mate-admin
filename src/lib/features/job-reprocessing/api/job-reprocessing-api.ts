import { getJson, postJson } from '$lib/api/http-client';
import type {
	AuditEventPage,
	FailedJobDetail,
	FailedJobPage,
	ItemFailurePage,
	ReprocessResult
} from '../domain/job-reprocessing';

type Fetch = typeof fetch;
type Identifier = string | number;

const PATH = '/v1/admin/nara/processing-jobs';

interface FailedJobPageDto extends Omit<FailedJobPage, 'items'> {
	items: Array<
		Omit<FailedJobPage['items'][number], 'id' | 'collectionRunId'> & {
			processingJobId: Identifier;
			collectionRunId: Identifier | null;
		}
	>;
}

interface FailedJobDetailDto extends Omit<FailedJobDetail, 'id' | 'collectionRunId'> {
	processingJobId: Identifier;
	collectionRunId: Identifier | null;
}

interface ItemFailurePageDto extends Omit<ItemFailurePage, 'items'> {
	items: Array<Omit<ItemFailurePage['items'][number], 'id'> & { failureId: Identifier }>;
}

interface AuditEventPageDto extends Omit<AuditEventPage, 'items'> {
	items: Array<
		Omit<AuditEventPage['items'][number], 'id' | 'actorId' | 'targetId'> & {
			auditEventId: Identifier;
			actorId: Identifier;
			targetId: Identifier;
		}
	>;
}

interface ReprocessResultDto extends Omit<ReprocessResult, 'jobId' | 'auditEventId'> {
	processingJobId: Identifier;
	auditEventId: Identifier;
}

const mapJob = <T extends { processingJobId: Identifier; collectionRunId: Identifier | null }>(
	dto: T
) => ({
	...dto,
	id: String(dto.processingJobId),
	collectionRunId: dto.collectionRunId == null ? null : String(dto.collectionRunId)
});

export async function getFailedJobs(fetcher: Fetch, page = 0): Promise<FailedJobPage> {
	const query = new URLSearchParams({ status: 'FAILED', page: String(page), size: '20' });
	const dto = await getJson<FailedJobPageDto>(fetcher, PATH, query);
	return { ...dto, items: dto.items.map(mapJob) };
}

export async function getFailedJob(fetcher: Fetch, id: string): Promise<FailedJobDetail> {
	return mapJob(await getJson<FailedJobDetailDto>(fetcher, `${PATH}/${encodeURIComponent(id)}`));
}

export async function getItemFailures(
	fetcher: Fetch,
	id: string,
	page = 0
): Promise<ItemFailurePage> {
	const query = new URLSearchParams({ page: String(page), size: '20' });
	const dto = await getJson<ItemFailurePageDto>(
		fetcher,
		`${PATH}/${encodeURIComponent(id)}/item-failures`,
		query
	);
	return { ...dto, items: dto.items.map((item) => ({ ...item, id: String(item.failureId) })) };
}

export async function getJobAuditEvents(fetcher: Fetch, id: string): Promise<AuditEventPage> {
	const query = new URLSearchParams({
		targetType: 'PROCESSING_JOB',
		targetId: id,
		page: '0',
		size: '20'
	});
	const dto = await getJson<AuditEventPageDto>(fetcher, '/v1/admin/audit-events', query);
	return {
		...dto,
		items: dto.items.map((item) => ({
			...item,
			id: String(item.auditEventId),
			actorId: String(item.actorId),
			targetId: String(item.targetId)
		}))
	};
}

export interface AuditEventQuery {
	page?: number;
	action?: string;
	result?: 'SUCCEEDED' | 'FAILED' | 'DUPLICATE';
	targetType?: string;
}

export async function getAuditEvents(
	fetcher: Fetch,
	query: AuditEventQuery = {}
): Promise<AuditEventPage> {
	const searchParams = new URLSearchParams({
		page: String(query.page ?? 0),
		size: '20'
	});
	if (query.action) searchParams.set('action', query.action);
	if (query.result) searchParams.set('result', query.result);
	if (query.targetType) searchParams.set('targetType', query.targetType);

	const dto = await getJson<AuditEventPageDto>(fetcher, '/v1/admin/audit-events', searchParams);
	return {
		...dto,
		items: dto.items.map((item) => ({
			...item,
			id: String(item.auditEventId),
			actorId: String(item.actorId),
			targetId: String(item.targetId)
		}))
	};
}

export async function reprocessJob(
	fetcher: Fetch,
	id: string,
	reason: string
): Promise<ReprocessResult> {
	const dto = await postJson<ReprocessResultDto>(
		fetcher,
		`${PATH}/${encodeURIComponent(id)}/reprocess`,
		{ reason }
	);
	const { processingJobId, auditEventId, ...result } = dto;
	return {
		...result,
		jobId: String(processingJobId),
		auditEventId: String(auditEventId)
	};
}
