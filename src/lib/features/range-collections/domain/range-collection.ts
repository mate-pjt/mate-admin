import type {
	CoverageGroupKey,
	CoverageState
} from '$lib/features/collection-coverage/domain/collection-coverage';

export type RangeGroup = CoverageGroupKey;
export type RangeState<T extends string> = CoverageState<T>;
export const rangeModes = ['MISSING_ONLY', 'FORCE'] as const;
export type RangeMode = (typeof rangeModes)[number];
export const rangeCollectionProfiles = ['LIST_ONLY', 'LIST_WITH_DETAILS'] as const;
export type RangeCollectionProfile = (typeof rangeCollectionProfiles)[number];
export const rangeExpectedOperations = [
	'BID_NOTICE_LIST',
	'LICENSE_LIMIT',
	'PARTICIPATION_REGION',
	'BASE_AMOUNT',
	'PURCHASE_ITEM',
	'BID_RESULT'
] as const;
export type RangeExpectedOperation = (typeof rangeExpectedOperations)[number];
export const rangeOperationStatuses = [
	'PENDING',
	'RUNNING',
	'COMPLETED',
	'PARTIALLY_FAILED',
	'FAILED',
	'SKIPPED',
	'ABORTED'
] as const;
/** 실제 원문 처리 작업과 행의 집계이며 공고 수나 공개 여부가 아니다. */
export interface RangeOperationCounts {
	sourcePayloadCount: number;
	pendingPayloadCount: number;
	processedPayloadCount: number;
	partiallyProcessedPayloadCount: number;
	failedPayloadCount: number;
	itemCount: number;
	failedItemCount: number;
}
export interface RangeOperationObservation extends RangeOperationCounts {
	operation: RangeState<RangeExpectedOperation>;
	status: RangeState<(typeof rangeOperationStatuses)[number]>;
}
export const rangeRequestStatuses = ['ACCEPTED', 'NO_ACTION'] as const;
export const rangeTargetStatuses = [
	'QUEUED',
	'RUNNING',
	'RETRY_WAIT',
	'SUCCEEDED',
	'NEEDS_REVIEW'
] as const;
export const rangeIntervalKinds = ['SELECTED', 'ACCEPTED', 'EXCLUDED', 'CONFLICTING'] as const;
export const rangeIntervalReasons = [
	'ALREADY_VERIFIED',
	'BACKOFF',
	'NEEDS_REVIEW',
	'RESERVED'
] as const;
export const rangeReservationStatuses = ['HELD', 'RELEASED', 'NEEDS_REVIEW'] as const;

export interface RangeWindow {
	windowStart: string;
	windowEndExclusive: string;
}
export interface RangeSelection extends RangeWindow {
	expectedGroups: RangeGroup[];
}
export interface RangePreviewInput {
	selection: RangeSelection;
	mode: RangeMode;
	pageSize: number;
	collectionProfile?: RangeCollectionProfile;
}
export interface RangeCollectionPlan {
	collectionProfile: RangeState<RangeCollectionProfile>;
	expectedOperations: RangeState<RangeExpectedOperation>[];
}
export interface RangePreviewConfirmation {
	previewedAt: string;
	stateFingerprint: string;
}
export interface RangeCreateInput extends RangePreviewInput {
	requestKey: string;
	reason: string;
	forceConfirmed: boolean;
	preview: RangePreviewConfirmation;
}
export interface RangeSummary {
	selectedGroupDurationSeconds: number;
	acceptedGroupDurationSeconds: number;
	excludedGroupDurationSeconds: number;
	conflictingGroupDurationSeconds: number;
	selectedIntervalCount: number;
	acceptedIntervalCount: number;
	excludedIntervalCount: number;
	conflictingIntervalCount: number;
	targetCount: number;
	selectionFullyScheduled: boolean;
}
export interface RangeInterval {
	group: RangeGroup;
	start: string;
	endExclusive: string;
	kind: RangeState<(typeof rangeIntervalKinds)[number]>;
	reason: RangeState<(typeof rangeIntervalReasons)[number]> | null;
	failureCount: number | null;
	nextEligibleAt: string | null;
	targetId: string | null;
	reservationStatus: RangeState<(typeof rangeReservationStatuses)[number]> | null;
}
export interface RangeExecutableTarget extends RangeWindow {
	expectedGroups: RangeGroup[];
}
export interface RangePreview extends RangeCollectionPlan {
	previewedAt: string;
	expiresAt: string;
	stateFingerprint: string;
	normalizedSelection: RangeSelection;
	mode: RangeState<RangeMode>;
	pageSize: number;
	summary: RangeSummary;
	selectedIntervals: RangeInterval[];
	acceptedIntervals: RangeInterval[];
	executableTargets: RangeExecutableTarget[];
	excludedIntervals: RangeInterval[];
	conflictingIntervals: RangeInterval[];
	forceConfirmationRequired: boolean;
	noAction: boolean;
	operation: RangeState<'BID_NOTICE_LIST'>;
	timeZone: 'Asia/Seoul';
	pollAfterSeconds: number | null;
}
export interface RangeRequest extends RangeCollectionPlan {
	requestId: string;
	requestKey: string;
	status: RangeState<(typeof rangeRequestStatuses)[number]>;
	/** 서버 값 자체를 보존한다. 알 수 없는 상태를 성공으로 분류하는 근거가 아니다. */
	terminal: boolean;
	activeTargetCount: number;
	acceptedAt: string;
	actor: string;
	normalizedSelection: RangeSelection;
	mode: RangeState<RangeMode>;
	pageSize: number;
	reason: string;
	forceConfirmed: boolean;
	summary: RangeSummary;
	operation: RangeState<'BID_NOTICE_LIST'>;
	timeZone: 'Asia/Seoul';
	pollAfterSeconds: number | null;
}
export interface RangeTarget extends RangeExecutableTarget {
	targetId: string;
	status: RangeState<(typeof rangeTargetStatuses)[number]>;
	queueDeadlineAt: string;
	terminal: boolean;
	attemptId: string | null;
	runId: string | null;
	operations: RangeOperationObservation[] | null;
}
export interface RangePageQuery {
	page: number;
	size: number;
}
export interface RangeDetailQuery {
	targetPage: number;
	targetSize: number;
	intervalPage: number;
	intervalSize: number;
}
export interface RangePage<T> extends RangePageQuery {
	items: T[];
	totalElements: number;
	totalPages: number;
}
export interface RangeRequestDetail {
	request: RangeRequest;
	targets: RangePage<RangeTarget>;
	intervals: RangePage<RangeInterval>;
}

/** 알려진 요청의 처리 종료만 확인하며 원래 선택 전체의 수집 성공으로 해석하지 않는다. */
export function isKnownRangeRequestTerminal(request: RangeRequest): boolean {
	return (
		request.operation.kind === 'known' &&
		request.mode.kind === 'known' &&
		request.status.kind === 'known' &&
		request.terminal &&
		request.activeTargetCount === 0
	);
}
