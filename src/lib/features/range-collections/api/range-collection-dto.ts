import type {
	RangeExecutableTarget,
	RangeGroup,
	RangePageQuery,
	RangeSelection,
	RangeSummary
} from '../domain/range-collection';

/** 실제 HTTP enum은 문자열이며, 검증 후 mapper가 known/unknown을 구분한다. */
export interface RangeIntervalDto {
	group: RangeGroup;
	start: string;
	endExclusive: string;
	kind: string;
	reason: string | null;
	failureCount: number | null;
	nextEligibleAt: string | null;
	targetId: string | null;
	reservationStatus: string | null;
}
export interface RangeCollectionPlanDto {
	collectionProfile: string;
	expectedOperations: string[];
}
export interface RangePreviewDto extends RangeCollectionPlanDto {
	previewedAt: string;
	expiresAt: string;
	stateFingerprint: string;
	normalizedSelection: RangeSelection;
	mode: string;
	pageSize: number;
	summary: RangeSummary;
	selectedIntervals: RangeIntervalDto[];
	acceptedIntervals: RangeIntervalDto[];
	executableTargets: RangeExecutableTarget[];
	excludedIntervals: RangeIntervalDto[];
	conflictingIntervals: RangeIntervalDto[];
	forceConfirmationRequired: boolean;
	noAction: boolean;
	operation: string;
	timeZone: 'Asia/Seoul';
	pollAfterSeconds: number | null;
}
export interface RangeRequestDto extends RangeCollectionPlanDto {
	requestId: string;
	requestKey: string;
	status: string;
	terminal: boolean;
	activeTargetCount: number;
	acceptedAt: string;
	actor: string;
	normalizedSelection: RangeSelection;
	mode: string;
	pageSize: number;
	reason: string;
	forceConfirmed: boolean;
	summary: RangeSummary;
	operation: string;
	timeZone: 'Asia/Seoul';
	pollAfterSeconds: number | null;
}
export interface RangeOperationObservationDto {
	operation: string;
	status: string;
	sourcePayloadCount: number;
	pendingPayloadCount: number;
	processedPayloadCount: number;
	partiallyProcessedPayloadCount: number;
	failedPayloadCount: number;
	itemCount: number;
	failedItemCount: number;
}
export interface RangeTargetDto extends RangeExecutableTarget {
	targetId: string;
	status: string;
	queueDeadlineAt: string;
	terminal: boolean;
	attemptId: string | null;
	/** 기존 runId만 JSON Long이다. request/target/attempt 문자열 ID와 구별한다. */
	runId: number | null;
	operations?: RangeOperationObservationDto[] | null;
}
export interface RangePageDto<T> extends RangePageQuery {
	items: T[];
	totalElements: number;
	totalPages: number;
}
export interface RangeRequestDetailDto {
	request: RangeRequestDto;
	targets: RangePageDto<RangeTargetDto>;
	intervals: RangePageDto<RangeIntervalDto>;
}
