export const collectionRunStatuses = [
	'RUNNING',
	'COMPLETED',
	'PARTIALLY_FAILED',
	'FAILED'
] as const;

export type CollectionRunStatus = (typeof collectionRunStatuses)[number];

export const collectionOperations = [
	'BID_NOTICE_LIST',
	'LICENSE_LIMIT',
	'PARTICIPATION_REGION',
	'BASE_AMOUNT'
] as const;

export type CollectionOperation = (typeof collectionOperations)[number];

export const collectionOperationStatuses = [
	'PENDING',
	'RUNNING',
	'COMPLETED',
	'PARTIALLY_FAILED',
	'FAILED',
	'SKIPPED',
	'ABORTED'
] as const;

export type CollectionOperationStatus = (typeof collectionOperationStatuses)[number];

export const processingJobStatuses = [
	'RECEIVED',
	'PROCESSING',
	'RETRY_WAIT',
	'PROCESSED',
	'PARTIALLY_PROCESSED',
	'FAILED'
] as const;

export type ProcessingJobStatus = (typeof processingJobStatuses)[number];

export type CollectionMode = 'INCREMENTAL' | 'BACKFILL' | 'MANUAL_REPAIR';

export interface JobSummary {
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

export interface CollectionRunOperationSummary {
	operation: CollectionOperation;
	status: CollectionOperationStatus;
	totalCount: number;
	fetchedCount: number;
	sourcePayloadCount: number;
	startedAt: string | null;
	completedAt: string | null;
	errorCode: string | null;
	errorMessage: string | null;
	jobSummary: JobSummary;
}

export interface CollectionRunSummary {
	id: string;
	key: string;
	mode: CollectionMode;
	windowStart: string;
	windowEnd: string;
	status: CollectionRunStatus;
	startedAt: string;
	completedAt: string | null;
	operations: Pick<CollectionRunOperationSummary, 'operation' | 'status'>[];
	jobSummary: JobSummary;
}

export interface CollectionRunDetail extends CollectionRunSummary {
	errorMessage: string | null;
	operations: CollectionRunOperationSummary[];
}

export interface ProcessingJob {
	id: string;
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

export interface CollectionRunPage {
	items: CollectionRunSummary[];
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

export interface ProcessingJobPage {
	items: ProcessingJob[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}
