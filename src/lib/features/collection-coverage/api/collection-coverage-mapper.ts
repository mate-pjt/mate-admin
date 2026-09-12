import {
	attemptStatuses,
	coverageStatuses,
	scopeStatuses,
	type CoverageAttempt,
	type CoverageDay,
	type CoverageDetail,
	type CoverageRange,
	type CoverageState
} from '../domain/collection-coverage';
import type {
	CoverageAttemptDto,
	CoverageDayDto,
	CoverageDetailDto,
	CoverageRangeDto
} from './collection-coverage-dto';

/** 알려진 상태만 해석하며 미래 서버 상태는 원문을 가진 명시적 unknown으로 남긴다. */
function state<T extends string>(raw: string, known: readonly T[]): CoverageState<T> {
	return known.includes(raw as T) ? { kind: 'known', value: raw as T } : { kind: 'unknown', raw };
}
/** 목록 완료와 독립인 상세 상태 및 null 집계를 그대로 전달한다. */
function detail(dto: CoverageDetailDto): CoverageDetail {
	return {
		status: state(dto.status, ['UNKNOWN']),
		counts: dto.counts === null ? null : { ...dto.counts }
	};
}
/** 정밀도 검증을 통과한 실제 실행 ID만 화면 문자열로 바꾼다. */
function attempt(dto: CoverageAttemptDto | null): CoverageAttempt | null {
	return dto === null
		? null
		: { ...dto, runId: String(dto.runId), status: state(dto.status, attemptStatuses) };
}
/** 서버 날짜별 대표 상태와 그룹별 시간 합계를 재판정 없이 화면 모델로 옮긴다. */
export function toCoverageRange(dto: CoverageRangeDto): CoverageRange {
	return {
		...dto,
		days: dto.days.map((day) => ({
			...day,
			listCoverage: {
				...day.listCoverage,
				operation: state(day.listCoverage.operation, ['BID_NOTICE_LIST']),
				coverageStatus: state(day.listCoverage.coverageStatus, coverageStatuses)
			},
			detailAcquisition: detail(day.detailAcquisition)
		}))
	};
}
/** 칸의 상태·근거·최근 실패를 각각 보존하여 실패가 과거 인증을 덮어쓰지 않게 한다. */
export function toCoverageDay(dto: CoverageDayDto): CoverageDay {
	return {
		...dto,
		evidence: dto.evidence.map((item) => ({ ...item, runId: String(item.runId) })),
		slots: dto.slots.map((slot) => ({
			...slot,
			detailAcquisition: detail(slot.detailAcquisition),
			listCoverage: {
				...slot.listCoverage,
				operation: state(slot.listCoverage.operation, ['BID_NOTICE_LIST']),
				coverageStatus: state(slot.listCoverage.coverageStatus, coverageStatuses),
				scopeStatus: state(slot.listCoverage.scopeStatus, scopeStatuses),
				groups: slot.listCoverage.groups.map((group) => ({
					...group,
					coverageStatus: state(group.coverageStatus, coverageStatuses),
					latestAttempt: attempt(group.latestAttempt),
					unverifiedAttempt: attempt(group.unverifiedAttempt)
				}))
			}
		}))
	};
}
