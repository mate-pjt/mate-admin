import type {
	CollectionMode,
	CollectionOperation,
	CollectionOperationStatus,
	CollectionRunDetail,
	CollectionRunPage,
	CollectionRunStatus,
	JobSummary,
	ProcessingJob,
	ProcessingJobPage,
	ProcessingJobStatus
} from '../domain/collection-run';

type Identifier = string | number;

interface JobSummaryDto {
	totalJobCount: number;
	activeJobCount: number;
	processedJobCount: number;
	partiallyProcessedJobCount: number;
	failedJobCount: number;
	itemCount: number;
	succeededItemCount: number;
	failedItemCount: number;
	excludedItemCount: number;
}

interface OperationDto {
	operation: CollectionOperation;
	status: CollectionOperationStatus;
	totalCount?: number;
	fetchedCount?: number;
	sourcePayloadCount?: number;
	startedAt?: string | null;
	completedAt?: string | null;
	errorCode?: string | null;
	errorMessage?: string | null;
	jobSummary?: JobSummaryDto;
}

interface CollectionRunSummaryDto {
	collectionRunId: Identifier;
	collectionRunKey: string;
	collectionMode: CollectionMode;
	windowStart: string;
	windowEnd: string;
	status: CollectionRunStatus;
	startedAt: string;
	completedAt: string | null;
	operations: OperationDto[];
	jobSummary: JobSummaryDto;
}

export interface CollectionRunListDto {
	items: CollectionRunSummaryDto[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
	summary: {
		totalRunCount: number;
		runningRunCount: number;
		activeJobCount: number;
		attentionRequiredRunCount: number;
	};
}

export interface CollectionRunDetailDto extends CollectionRunSummaryDto {
	errorMessage: string | null;
}

interface ProcessingJobDto {
	processingJobId: Identifier;
	payloadType: CollectionOperation;
	queryType: 'REGISTERED_AT' | 'BID_NOTICE_NO' | 'CHANGED_AT' | null;
	pageNo: number | null;
	status: ProcessingJobStatus;
	processingAttemptCount: number;
	nextRetryAt: string | null;
	itemCount: number;
	succeededItemCount: number;
	failedItemCount: number;
	excludedItemCount: number;
	processedAt: string | null;
	updatedAt: string;
	errorMessage: string | null;
}

export interface ProcessingJobListDto {
	items: ProcessingJobDto[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

const emptyJobSummary: JobSummary = {
	totalJobCount: 0,
	activeJobCount: 0,
	processedJobCount: 0,
	partiallyProcessedJobCount: 0,
	failedJobCount: 0,
	itemCount: 0,
	succeededItemCount: 0,
	failedItemCount: 0,
	excludedItemCount: 0
};

function toJobSummary(dto?: JobSummaryDto): JobSummary {
	return dto ? { ...dto } : { ...emptyJobSummary };
}

function toSummary(dto: CollectionRunSummaryDto) {
	return {
		id: String(dto.collectionRunId),
		key: dto.collectionRunKey,
		mode: dto.collectionMode,
		windowStart: dto.windowStart,
		windowEnd: dto.windowEnd,
		status: dto.status,
		startedAt: dto.startedAt,
		completedAt: dto.completedAt,
		operations: dto.operations.map(({ operation, status }) => ({ operation, status })),
		jobSummary: toJobSummary(dto.jobSummary)
	};
}

export function toCollectionRunPage(dto: CollectionRunListDto): CollectionRunPage {
	return {
		...dto,
		items: dto.items.map(toSummary)
	};
}

export function toCollectionRunDetail(dto: CollectionRunDetailDto): CollectionRunDetail {
	return {
		...toSummary(dto),
		errorMessage: dto.errorMessage,
		operations: dto.operations.map((operation) => ({
			operation: operation.operation,
			status: operation.status,
			totalCount: operation.totalCount ?? 0,
			fetchedCount: operation.fetchedCount ?? 0,
			sourcePayloadCount: operation.sourcePayloadCount ?? 0,
			startedAt: operation.startedAt ?? null,
			completedAt: operation.completedAt ?? null,
			errorCode: operation.errorCode ?? null,
			errorMessage: operation.errorMessage ?? null,
			jobSummary: toJobSummary(operation.jobSummary)
		}))
	};
}

export function toProcessingJobPage(dto: ProcessingJobListDto): ProcessingJobPage {
	return {
		...dto,
		items: dto.items.map((job): ProcessingJob => ({
			id: String(job.processingJobId),
			payloadType: job.payloadType,
			queryType: job.queryType,
			pageNo: job.pageNo,
			status: job.status,
			processingAttemptCount: job.processingAttemptCount,
			nextRetryAt: job.nextRetryAt,
			itemCount: job.itemCount,
			succeededItemCount: job.succeededItemCount,
			failedItemCount: job.failedItemCount,
			excludedItemCount: job.excludedItemCount,
			processedAt: job.processedAt,
			updatedAt: job.updatedAt,
			errorMessage: job.errorMessage
		}))
	};
}
