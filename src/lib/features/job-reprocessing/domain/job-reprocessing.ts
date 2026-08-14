import type {
	CollectionOperation,
	ProcessingJobStatus
} from '$lib/features/collection-runs/domain/collection-run';

export interface FailedJobSummary {
	id: string;
	collectionRunId: string | null;
	payloadType: CollectionOperation;
	pageNo: number | null;
	status: ProcessingJobStatus;
	processingAttemptCount: number;
	itemCount: number;
	succeededItemCount: number;
	failedItemCount: number;
	excludedItemCount: number;
	updatedAt: string;
	errorMessage: string | null;
}

export interface FailedJobPage {
	items: FailedJobSummary[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface FailedJobDetail extends FailedJobSummary {
	requestKey: string;
	collectionOperation: CollectionOperation | null;
	processingStartedAt: string | null;
	nextRetryAt: string | null;
	processedAt: string | null;
	createdAt: string;
	rawPayload: {
		sourceEndpoint: string;
		querySummary: string;
		receivedAt: string;
		preview: string;
		truncated: boolean;
	};
}

export interface ItemFailure {
	id: string;
	itemIndex: number;
	sourceItemKey: string | null;
	errorCode: string;
	field: string | null;
	message: string;
	resolutionStatus: 'UNRESOLVED' | 'RESOLVED' | 'IGNORED';
	createdAt: string;
}

export interface ItemFailurePage {
	items: ItemFailure[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface AuditEvent {
	id: string;
	occurredAt: string;
	actorId: string;
	actorName: string;
	action: string;
	targetType: string;
	targetId: string;
	result: 'SUCCEEDED' | 'FAILED' | 'DUPLICATE';
	summary: string;
	traceId: string | null;
}

export interface AuditEventPage {
	items: AuditEvent[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface ReprocessResult {
	jobId: string;
	status: ProcessingJobStatus;
	auditEventId: string;
	duplicate: boolean;
}
