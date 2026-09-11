export const businessTypes = ['CONSTRUCTION', 'GOODS', 'SERVICE'] as const;
export type CoverageBusinessType = (typeof businessTypes)[number];
export const sourceOperations = {
	CONSTRUCTION: 'GET_BID_PBLANC_LIST_INFO_CNSTWK',
	GOODS: 'GET_BID_PBLANC_LIST_INFO_THNG',
	SERVICE: 'GET_BID_PBLANC_LIST_INFO_SERVC'
} as const;
export type CoverageSourceOperation = (typeof sourceOperations)[CoverageBusinessType];
export const queryTypes = ['REGISTERED_AT', 'CHANGED_AT'] as const;
export type CoverageQueryType = (typeof queryTypes)[number];
export const coverageStatuses = [
	'NOT_APPLICABLE',
	'MISSING',
	'PARTIAL',
	'VERIFIED',
	'UNKNOWN'
] as const;
export const scopeStatuses = ['OUTSIDE_SCOPE', 'PARTIAL', 'FULL'] as const;
export const attemptStatuses = ['RUNNING', 'COMPLETED', 'PARTIALLY_FAILED', 'FAILED'] as const;

/** 새 서버 상태를 정상 값으로 바꾸지 않고, 알려진 UNKNOWN과도 구분한다. */
export type CoverageState<T extends string> =
	{ kind: 'known'; value: T } | { kind: 'unknown'; raw: string };
export type CoverageStatus = CoverageState<(typeof coverageStatuses)[number]>;
export interface CoverageGroupKey {
	sourceOperation: CoverageSourceOperation;
	queryType: CoverageQueryType;
}
export interface CoverageInterval {
	start: string;
	endExclusive: string;
}
export interface CoverageWindow {
	windowStart: string;
	windowEndExclusive: string;
}
export interface CoverageSelection {
	startDate: string;
	endDate: string;
	expectedGroups: CoverageGroupKey[];
}
export interface CoverageContext {
	timeZone: 'Asia/Seoul';
	asOf: string;
	selection: CoverageSelection;
	operationalConfigured: boolean;
	autoRecoveryConfigured: boolean;
	graceSeconds: number | null;
}
export interface CoverageDetail {
	status: CoverageState<'UNKNOWN'>;
	counts: Record<string, number> | null;
}
export interface CoverageSummary {
	operation: CoverageState<'BID_NOTICE_LIST'>;
	coverageStatus: CoverageStatus;
	/** 선택 그룹별 시간의 합계이며 하루 길이나 공고 수가 아니다. */
	managedDurationSeconds: number;
	eligibleDurationSeconds: number;
	coveredDurationSeconds: number;
	missingDurationSeconds: number;
	activeAttemptCount: number;
}
export interface CoverageDate {
	date: string;
	listCoverage: CoverageSummary;
	detailAcquisition: CoverageDetail;
}
export interface CoverageRange extends CoverageContext {
	days: CoverageDate[];
}
export interface CoverageEvidence extends CoverageGroupKey, CoverageWindow {
	evidenceId: string;
	runId: string;
	verifiedAt: string;
	pageCount: number;
	/** 등록/변경 사이 중복이 가능한 원천 응답 행 수다. */
	totalCount: number;
}
export interface CoverageAttempt extends CoverageWindow {
	runId: string;
	status: CoverageState<(typeof attemptStatuses)[number]>;
	startedAt: string;
}
export interface CoverageSuccess {
	evidenceId: string;
	verifiedAt: string;
}
export interface CoverageCoveredInterval extends CoverageInterval {
	evidenceIds: string[];
}
export interface CoverageGroup extends CoverageGroupKey {
	coverageStatus: CoverageStatus;
	managedIntervals: CoverageInterval[];
	eligibleIntervals: CoverageInterval[];
	coveredIntervals: CoverageCoveredInterval[];
	missingIntervals: CoverageInterval[];
	graceIntervals: CoverageInterval[];
	futureIntervals: CoverageInterval[];
	latestAttempt: CoverageAttempt | null;
	lastSuccess: CoverageSuccess | null;
	activeAttemptCount: number;
	unverifiedAttempt: CoverageAttempt | null;
}
export interface CoverageSlot extends CoverageWindow {
	listCoverage: {
		operation: CoverageState<'BID_NOTICE_LIST'>;
		coverageStatus: CoverageStatus;
		scopeStatus: CoverageState<(typeof scopeStatuses)[number]>;
		hasGracePeriod: boolean;
		hasFuturePeriod: boolean;
		activeAttemptCount: number;
		groups: CoverageGroup[];
	};
	detailAcquisition: CoverageDetail;
}
export interface CoverageDay extends CoverageContext {
	date: string;
	evidence: CoverageEvidence[];
	slots: CoverageSlot[];
}
