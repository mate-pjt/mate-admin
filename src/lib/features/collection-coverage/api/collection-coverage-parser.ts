import type {
	CoverageContext,
	CoverageGroupKey,
	CoverageInterval,
	CoverageWindow
} from '../domain/collection-coverage';
import { CoverageContractError } from '../domain/collection-coverage-error';
import {
	coverageDayStartNanos,
	coverageInstantNanos,
	expectedCoverageGroups,
	isCoverageDate,
	validateCoverageRangeQuery,
	type CoverageRangeQuery
} from '../domain/collection-coverage-query';
import type {
	CoverageAttemptDto,
	CoverageDayDto,
	CoverageDetailDto,
	CoverageEvidenceDto,
	CoverageGroupDto,
	CoverageRangeDto,
	CoverageSlotDto,
	CoverageSummaryDto
} from './collection-coverage-dto';

type RecordValue = Record<string, unknown>;
type Reader<T> = (value: unknown, path: string) => T;

/** 실패한 필드 위치만 남기고 원문이나 임의 복구 데이터를 반환하지 않는다. */
function fail(path: string): never {
	throw new CoverageContractError(path);
}
/** JSON 객체 외의 값은 필드 접근 전에 거절한다. */
function object(value: unknown, path: string): RecordValue {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(path);
	return value as RecordValue;
}
/** 식별자와 상태 문자열의 누락·빈 값을 구분 없이 정상 값으로 받아들이지 않는다. */
function string(value: unknown, path: string): string {
	return typeof value === 'string' && value.trim().length > 0 ? value : fail(path);
}
/** 수치의 정밀도를 잃는 Long과 음수·비정수는 안전한 화면 값으로 변환할 수 없다. */
function integer(value: unknown, path: string, minimum = 0): number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum
		? value
		: fail(path);
}
function boolean(value: unknown, path: string): boolean {
	return typeof value === 'boolean' ? value : fail(path);
}
/** 배열 자체와 각 요소를 검증하며 빠진 배열을 빈 목록으로 채우지 않는다. */
function array<T>(value: unknown, path: string, reader: Reader<T>): T[] {
	if (!Array.isArray(value)) return fail(path);
	return value.map((entry, index) => reader(entry, `${path}[${index}]`));
}
function nullable<T>(value: unknown, path: string, reader: Reader<T>): T | null {
	return value === null ? null : reader(value, path);
}
/** 서버 Instant를 UTC·최대 9자리 소수초로 확인하고 원문을 보존한다. */
function instant(value: unknown, path: string): string {
	const result = string(value, path);
	return coverageInstantNanos(result) !== null ? result : fail(path);
}
function date(value: unknown, path: string): string {
	return isCoverageDate(value) ? value : fail(path);
}
function groupKey(group: CoverageGroupKey): string {
	return `${group.sourceOperation}/${group.queryType}`;
}
/** 실제 지원 그룹만 수용한다. 알 수 없는 상태와 알 수 없는 조회 대상을 혼동하지 않는다. */
function group(value: unknown, path: string): CoverageGroupKey {
	const row = object(value, path);
	const found = expectedCoverageGroups().find(
		(item) => item.sourceOperation === row.sourceOperation && item.queryType === row.queryType
	);
	return found ? { ...found } : fail(path);
}
/** 집합 크기와 구성원을 모두 비교하여 중복으로 누락이 가려지지 않게 한다. */
function sameSet(actual: string[], expected: string[], path: string): void {
	if (
		new Set(actual).size !== actual.length ||
		actual.length !== expected.length ||
		actual.some((item) => !expected.includes(item))
	)
		fail(path);
}
/** 요청 조건과 응답 선택을 대조하여 늦거나 잘못 라우팅된 응답을 정상 결과로 쓰지 않는다. */
function context(row: RecordValue, query: CoverageRangeQuery): CoverageContext {
	validateCoverageRangeQuery(query);
	const selection = object(row.selection, 'selection');
	const startDate = date(selection.startDate, 'selection.startDate');
	const endDate = date(selection.endDate, 'selection.endDate');
	if (startDate !== query.startDate || endDate !== query.endDate) fail('selection');
	const expectedGroups = array(selection.expectedGroups, 'selection.expectedGroups', group);
	sameSet(
		expectedGroups.map(groupKey),
		expectedCoverageGroups(query.businessType).map(groupKey),
		'selection.expectedGroups'
	);
	if (row.timeZone !== 'Asia/Seoul') fail('timeZone');
	return {
		timeZone: 'Asia/Seoul',
		asOf: instant(row.asOf, 'asOf'),
		selection: { startDate, endDate, expectedGroups },
		operationalConfigured: boolean(row.operationalConfigured, 'operationalConfigured'),
		autoRecoveryConfigured: boolean(row.autoRecoveryConfigured, 'autoRecoveryConfigured'),
		graceSeconds: nullable(row.graceSeconds, 'graceSeconds', integer)
	};
}
/** 상세 미확인과 null 집계를 보존하며 counts의 값만 정수 계약으로 확인한다. */
function detail(value: unknown, path: string): CoverageDetailDto {
	const row = object(value, path);
	return {
		status: string(row.status, `${path}.status`),
		counts: nullable(row.counts, `${path}.counts`, (value, at) =>
			Object.fromEntries(
				Object.entries(object(value, at)).map(([key, count]) => [
					key,
					integer(count, `${at}.${key}`)
				])
			)
		)
	};
}
/** 그룹별 시간 합계와 서버 대표 상태를 읽기만 하며 합계로 상태를 재계산하지 않는다. */
function summary(value: unknown, path: string): CoverageSummaryDto {
	const row = object(value, path);
	return {
		operation: string(row.operation, `${path}.operation`),
		coverageStatus: string(row.coverageStatus, `${path}.coverageStatus`),
		managedDurationSeconds: integer(row.managedDurationSeconds, `${path}.managedDurationSeconds`),
		eligibleDurationSeconds: integer(
			row.eligibleDurationSeconds,
			`${path}.eligibleDurationSeconds`
		),
		coveredDurationSeconds: integer(row.coveredDurationSeconds, `${path}.coveredDurationSeconds`),
		missingDurationSeconds: integer(row.missingDurationSeconds, `${path}.missingDurationSeconds`),
		activeAttemptCount: integer(row.activeAttemptCount, `${path}.activeAttemptCount`)
	};
}
/** 빈 구간과 역전 구간을 거절한다. 나노초가 다른 끝점도 정확하게 비교한다. */
function interval(value: unknown, path: string): CoverageInterval {
	const row = object(value, path);
	const start = instant(row.start, `${path}.start`);
	const endExclusive = instant(row.endExclusive, `${path}.endExclusive`);
	if (coverageInstantNanos(start)! >= coverageInstantNanos(endExclusive)!) fail(path);
	return { start, endExclusive };
}
/** 실행·표시 칸의 원래 조회 경계를 일반 반개구간과 같은 기준으로 확인한다. */
function window(row: RecordValue, path: string): CoverageWindow {
	const parsed = interval({ start: row.windowStart, endExclusive: row.windowEndExclusive }, path);
	return { windowStart: parsed.start, windowEndExclusive: parsed.endExclusive };
}
/** 실제 시도 순서와 상태를 보존한다. 실패 시도는 별도 인증 근거를 지우지 않는다. */
function attempt(value: unknown, path: string): CoverageAttemptDto {
	const row = object(value, path);
	return {
		...window(row, path),
		runId: integer(row.runId, `${path}.runId`, 1),
		status: string(row.status, `${path}.status`),
		startedAt: instant(row.startedAt, `${path}.startedAt`)
	};
}
/** 직접 표시할 저장 근거만 읽고 요청 원문이나 응답의 미지 필드는 전달하지 않는다. */
function evidence(value: unknown, path: string): CoverageEvidenceDto {
	const row = object(value, path);
	return {
		...group(row, path),
		...window(row, path),
		evidenceId: string(row.evidenceId, `${path}.evidenceId`),
		runId: integer(row.runId, `${path}.runId`, 1),
		verifiedAt: instant(row.verifiedAt, `${path}.verifiedAt`),
		pageCount: integer(row.pageCount, `${path}.pageCount`, 1),
		totalCount: integer(row.totalCount, `${path}.totalCount`)
	};
}
/** 날짜 범위의 모든 날짜를 정확히 한 번 받아야 하며 빠진 날짜를 정상/빈 날로 채우지 않는다. */
export function parseCoverageRange(value: unknown, query: CoverageRangeQuery): CoverageRangeDto {
	const row = object(value, 'response');
	const parsedContext = context(row, query);
	const days = array(row.days, 'days', (value, path) => {
		const day = object(value, path);
		return {
			date: date(day.date, `${path}.date`),
			listCoverage: summary(day.listCoverage, `${path}.listCoverage`),
			detailAcquisition: detail(day.detailAcquisition, `${path}.detailAcquisition`)
		};
	});
	const expectedDates: string[] = [];
	for (
		let time = Date.parse(query.startDate);
		time <= Date.parse(query.endDate);
		time += 86_400_000
	)
		expectedDates.push(new Date(time).toISOString().slice(0, 10));
	sameSet(
		days.map((day) => day.date),
		expectedDates,
		'days'
	);
	return { ...parsedContext, days };
}
/** 근거가 같은 그룹의 실제 구간을 증명하는지 확인하며 인증 상태 자체를 새로 판단하지 않는다. */
function readGroup(
	value: unknown,
	path: string,
	slot: CoverageWindow,
	evidenceById: Map<string, CoverageEvidenceDto>
): CoverageGroupDto {
	const row = object(value, path);
	const key = group(row, path);
	const slotStart = coverageInstantNanos(slot.windowStart)!;
	const slotEnd = coverageInstantNanos(slot.windowEndExclusive)!;
	// 각 종류의 구간이 현재 표시 칸을 벗어나 다른 칸의 근거처럼 보이지 않게 한다.
	const inSlot: Reader<CoverageInterval> = (value, at) => {
		const parsed = interval(value, at);
		if (
			coverageInstantNanos(parsed.start)! < slotStart ||
			coverageInstantNanos(parsed.endExclusive)! > slotEnd
		)
			fail(at);
		return parsed;
	};
	// ID가 실제 있어도 업무·등록/변경 대상이 다르면 이 그룹의 증거로 쓸 수 없다.
	const findEvidence = (id: string, at: string): CoverageEvidenceDto => {
		const found = evidenceById.get(id);
		if (!found || groupKey(found) !== groupKey(key)) return fail(at);
		return found;
	};
	return {
		...key,
		coverageStatus: string(row.coverageStatus, `${path}.coverageStatus`),
		managedIntervals: array(row.managedIntervals, `${path}.managedIntervals`, inSlot),
		eligibleIntervals: array(row.eligibleIntervals, `${path}.eligibleIntervals`, inSlot),
		missingIntervals: array(row.missingIntervals, `${path}.missingIntervals`, inSlot),
		graceIntervals: array(row.graceIntervals, `${path}.graceIntervals`, inSlot),
		futureIntervals: array(row.futureIntervals, `${path}.futureIntervals`, inSlot),
		coveredIntervals: array(row.coveredIntervals, `${path}.coveredIntervals`, (value, at) => {
			const covered = object(value, at);
			const parsed = inSlot(value, at);
			const evidenceIds = array(covered.evidenceIds, `${at}.evidenceIds`, string);
			if (evidenceIds.length === 0 || new Set(evidenceIds).size !== evidenceIds.length)
				fail(`${at}.evidenceIds`);
			for (const id of evidenceIds) {
				const evidence = findEvidence(id, `${at}.evidenceIds`);
				if (
					coverageInstantNanos(evidence.windowStart)! > coverageInstantNanos(parsed.start)! ||
					coverageInstantNanos(evidence.windowEndExclusive)! <
						coverageInstantNanos(parsed.endExclusive)!
				)
					fail(`${at}.evidenceIds`);
			}
			return { ...parsed, evidenceIds };
		}),
		latestAttempt: nullable(row.latestAttempt, `${path}.latestAttempt`, attempt),
		unverifiedAttempt: nullable(row.unverifiedAttempt, `${path}.unverifiedAttempt`, attempt),
		activeAttemptCount: integer(row.activeAttemptCount, `${path}.activeAttemptCount`),
		lastSuccess: nullable(row.lastSuccess, `${path}.lastSuccess`, (value, at) => {
			const success = object(value, at);
			const evidenceId = string(success.evidenceId, `${at}.evidenceId`);
			const verifiedAt = instant(success.verifiedAt, `${at}.verifiedAt`);
			if (
				coverageInstantNanos(findEvidence(evidenceId, at).verifiedAt) !==
				coverageInstantNanos(verifiedAt)
			)
				fail(at);
			return { evidenceId, verifiedAt };
		})
	};
}
/** KST 하루의 정확한 48칸과 선택 그룹·근거 참조를 검증하되 칸 대표 상태는 서버 값을 보존한다. */
export function parseCoverageDay(value: unknown, query: CoverageRangeQuery): CoverageDayDto {
	const row = object(value, 'response');
	const parsedContext = context(row, query);
	if (query.startDate !== query.endDate || date(row.date, 'date') !== query.startDate) fail('date');
	const dayStart = coverageDayStartNanos(query.startDate);
	const evidenceRows = array(row.evidence, 'evidence', evidence);
	const evidenceById = new Map(evidenceRows.map((item) => [item.evidenceId, item]));
	if (evidenceById.size !== evidenceRows.length) fail('evidence');
	const expectedKeys = parsedContext.selection.expectedGroups.map(groupKey);
	for (const item of evidenceRows) if (!expectedKeys.includes(groupKey(item))) fail('evidence');
	const slots = array(row.slots, 'slots', (value, path): CoverageSlotDto => {
		const slot = object(value, path);
		const bounds = window(slot, path);
		const list = object(slot.listCoverage, `${path}.listCoverage`);
		const groups = array(list.groups, `${path}.listCoverage.groups`, (value, at) =>
			readGroup(value, at, bounds, evidenceById)
		);
		sameSet(groups.map(groupKey), expectedKeys, `${path}.listCoverage.groups`);
		return {
			...bounds,
			listCoverage: {
				operation: string(list.operation, `${path}.listCoverage.operation`),
				coverageStatus: string(list.coverageStatus, `${path}.listCoverage.coverageStatus`),
				scopeStatus: string(list.scopeStatus, `${path}.listCoverage.scopeStatus`),
				hasGracePeriod: boolean(list.hasGracePeriod, `${path}.listCoverage.hasGracePeriod`),
				hasFuturePeriod: boolean(list.hasFuturePeriod, `${path}.listCoverage.hasFuturePeriod`),
				activeAttemptCount: integer(
					list.activeAttemptCount,
					`${path}.listCoverage.activeAttemptCount`
				),
				groups
			},
			detailAcquisition: detail(slot.detailAcquisition, `${path}.detailAcquisition`)
		};
	});
	const halfHour = 1_800_000_000_000n;
	sameSet(
		slots.map((slot) => coverageInstantNanos(slot.windowStart)!.toString()),
		Array.from({ length: 48 }, (_, index) => (dayStart + BigInt(index) * halfHour).toString()),
		'slots'
	);
	for (const slot of slots)
		if (
			coverageInstantNanos(slot.windowEndExclusive)! - coverageInstantNanos(slot.windowStart)! !==
			halfHour
		)
			fail('slots');
	return { ...parsedContext, date: query.startDate, evidence: evidenceRows, slots };
}
