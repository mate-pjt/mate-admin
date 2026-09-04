import type { ProcessingJobStatus } from '$lib/features/collection-runs/domain/collection-run';
import type {
	BidNoticeDataQualityStatus,
	BidResultCompleteness,
	EnrichmentStatus,
	SectionCollectionState,
	ValueAvailability
} from './bid-notice';

export type BidNoticeAdminAction =
	'RECOLLECT_PURCHASE_ITEMS' | 'RECOLLECT_BASE_AMOUNT' | 'RECOLLECT_A_VALUE';
export type BidNoticeExclusionStatus = 'INCLUDED' | 'EXCLUDED';
export type BidNoticeQualitySeverity = 'ERROR' | 'WARNING' | 'INFO';
export type BidNoticeAuditResult = 'ACCEPTED' | 'COMPLETED' | 'FAILED';
export type BidNoticeCollectionOperation =
	| 'BID_NOTICE_LIST'
	| 'LICENSE_LIMIT'
	| 'PARTICIPATION_REGION'
	| 'BASE_AMOUNT'
	| 'PURCHASE_ITEM'
	| 'BID_RESULT';
export type AdminBidNoticeListRowKind = 'NOTICE' | 'CLASSIFICATION';
export type BidNoticeBaseAmountScope = 'NOTICE' | 'CLASSIFICATION';
export type AdminBidNoticeListRowContractIssue =
	| 'INVALID_IDENTITY'
	| 'INVALID_CLASSIFICATION_COUNT'
	| 'INCONSISTENT_COUNT'
	| 'INVALID_BASE_AMOUNT'
	| 'DUPLICATE_KEY';

export interface AdminBidNoticeListRow {
	kind: AdminBidNoticeListRowKind;
	bidClsfcNo: string | null;
	knownClassificationCount: number;
	observedAt: string | null;
	baseAmount: number | null;
	baseAmountAvailability: ValueAvailability;
	key: string;
	contractIssue: AdminBidNoticeListRowContractIssue | null;
}

export interface BidNoticeManagementSummary {
	bidNoticeId?: string;
	userPublished: boolean;
	licenseLimitStatus: EnrichmentStatus;
	dataQualityStatus: BidNoticeDataQualityStatus;
	qualityIssueCount: number;
	qualityIssueCodes: string[];
	latestCollectionRunId: string | null;
	lastCollectedAt: string | null;
	lastEnrichedAt: string | null;
	updatedAt: string;
	revision: string;
	exclusionStatus: BidNoticeExclusionStatus;
	availableActions: BidNoticeAdminAction[];
}

export interface AdminBidNoticeCompactDisplayState {
	licenseLimit: SectionCollectionState;
	participationRegion: SectionCollectionState;
	baseAmount: SectionCollectionState;
	aValue: SectionCollectionState;
	purchaseItem: SectionCollectionState;
	purchaseItemStatus: EnrichmentStatus;
	bidResult: SectionCollectionState;
	bidResultCompleteness: BidResultCompleteness;
	projectAmountAvailability: ValueAvailability;
	pureConstructionCostAvailability: ValueAvailability;
}

export interface AdminBidNoticeListManagementSummary extends BidNoticeManagementSummary {
	scope: BidNoticeBaseAmountScope;
	knownClassificationCount: number;
	providedValueCount: number;
	minBaseAmount: number | null;
	maxBaseAmount: number | null;
	singleBaseAmount: number | null;
	lastCompleteSnapshotAt: string | null;
	classificationCatalogAvailability: ValueAvailability;
	displayState: AdminBidNoticeCompactDisplayState;
}

export interface BidNoticeQualityIssues {
	bidNoticeId: string;
	status: BidNoticeDataQualityStatus;
	issueCount: number;
	issues: Array<{
		code: string;
		label: string;
		description: string;
		severity: BidNoticeQualitySeverity;
	}>;
	revision: string;
}

export interface BidNoticeSourceTrace {
	key: string;
	operation: BidNoticeCollectionOperation;
	sourceEndpoint: string;
	requestKey: string;
	sourcePayloadId: string;
	processingJobId: string;
	collectionRunId: string | null;
	jobStatus: ProcessingJobStatus;
	processingAttemptCount: number;
	itemCount: number;
	succeededItemCount: number;
	failedItemCount: number;
	excludedItemCount: number;
	errorCode: string | null;
	safeErrorSummary: string | null;
	fetchedAt: string;
	updatedAt: string;
}

export interface BidNoticeAuditEvent {
	id: string;
	action: BidNoticeAdminAction;
	manualExecutionId: string;
	targetType: 'BID_NOTICE';
	targetId: string;
	actorPrincipal: string;
	actorOperatorId: string | null;
	result: BidNoticeAuditResult;
	safeSummary: string;
	errorCode: string | null;
	occurredAt: string;
}

export interface PageResult<T> {
	items: T[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface BidNoticeCommandAccepted {
	action: BidNoticeAdminAction;
	requestId: string;
	manualExecutionId: string;
	status: string;
	collectionRunId: string;
	collectionTargetId: string | null;
	duplicate: boolean;
}
