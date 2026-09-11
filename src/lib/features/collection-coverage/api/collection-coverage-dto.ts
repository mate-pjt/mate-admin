import type {
	CoverageContext,
	CoverageCoveredInterval,
	CoverageGroupKey,
	CoverageInterval,
	CoverageSelection,
	CoverageSuccess,
	CoverageWindow
} from '../domain/collection-coverage';

// NaraCoverageQueryResponse의 JSON 경계다. 상태 문자열은 검증 뒤 mapper가 해석한다.
export interface CoverageDetailDto {
	status: string;
	counts: Record<string, number> | null;
}
export interface CoverageSummaryDto {
	operation: string;
	coverageStatus: string;
	managedDurationSeconds: number;
	eligibleDurationSeconds: number;
	coveredDurationSeconds: number;
	missingDurationSeconds: number;
	activeAttemptCount: number;
}
export interface CoverageDateDto {
	date: string;
	listCoverage: CoverageSummaryDto;
	detailAcquisition: CoverageDetailDto;
}
export interface CoverageRangeDto extends CoverageContext {
	selection: CoverageSelection;
	days: CoverageDateDto[];
}
export interface CoverageEvidenceDto extends CoverageGroupKey, CoverageWindow {
	evidenceId: string;
	runId: number;
	verifiedAt: string;
	pageCount: number;
	totalCount: number;
}
export interface CoverageAttemptDto extends CoverageWindow {
	runId: number;
	status: string;
	startedAt: string;
}
export interface CoverageGroupDto extends CoverageGroupKey {
	coverageStatus: string;
	managedIntervals: CoverageInterval[];
	eligibleIntervals: CoverageInterval[];
	coveredIntervals: CoverageCoveredInterval[];
	missingIntervals: CoverageInterval[];
	graceIntervals: CoverageInterval[];
	futureIntervals: CoverageInterval[];
	latestAttempt: CoverageAttemptDto | null;
	lastSuccess: CoverageSuccess | null;
	activeAttemptCount: number;
	unverifiedAttempt: CoverageAttemptDto | null;
}
export interface CoverageSlotDto extends CoverageWindow {
	listCoverage: {
		operation: string;
		coverageStatus: string;
		scopeStatus: string;
		hasGracePeriod: boolean;
		hasFuturePeriod: boolean;
		activeAttemptCount: number;
		groups: CoverageGroupDto[];
	};
	detailAcquisition: CoverageDetailDto;
}
export interface CoverageDayDto extends CoverageContext {
	date: string;
	evidence: CoverageEvidenceDto[];
	slots: CoverageSlotDto[];
}
