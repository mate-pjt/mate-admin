import { coverageInstantNanos } from '$lib/features/collection-coverage/domain/collection-coverage-query';
import { RangeContractError } from '../domain/range-collection-error';
import {
	isRangeId,
	isRangeRequestKey,
	normalizeRangeGroups,
	normalizeRangeSelection,
	rangeGroupKey
} from '../domain/range-collection-input';
import { validateRangePage } from '../domain/range-collection-query';
import {
	rangeIntervalKinds,
	rangeIntervalReasons,
	rangeModes,
	rangeExpectedOperations,
	type RangeExecutableTarget,
	type RangeGroup,
	type RangeSelection,
	type RangeSummary
} from '../domain/range-collection';
import type {
	RangeIntervalDto,
	RangePageDto,
	RangePreviewDto,
	RangeRequestDetailDto,
	RangeRequestDto,
	RangeTargetDto
} from './range-collection-dto';

function fail(field: string): never {
	throw new RangeContractError(field);
}
/** 구응답은 두 필드가 함께 없을 때만 목록 기본값을 적용하며, 알려진 수행 계획의 모순은 거절한다. */
function collectionPlan(row: Record<string, unknown>, selected: RangeSelection) {
	if (!('collectionProfile' in row) && !('expectedOperations' in row)) {
		return { collectionProfile: 'LIST_ONLY', expectedOperations: ['BID_NOTICE_LIST'] };
	}
	const collectionProfile = text(row.collectionProfile, 'collectionProfile');
	const expectedOperations = array(row.expectedOperations, 'expectedOperations', 20, text);
	if (!expectedOperations.length || new Set(expectedOperations).size !== expectedOperations.length)
		fail('expectedOperations');
	if (collectionProfile === 'LIST_WITH_DETAILS' && row.mode === 'MISSING_ONLY')
		fail('collectionProfile.mode');
	if (
		(collectionProfile === 'LIST_ONLY' || collectionProfile === 'LIST_WITH_DETAILS') &&
		expectedOperations.every((item) =>
			rangeExpectedOperations.includes(item as (typeof rangeExpectedOperations)[number])
		)
	) {
		const expected =
			collectionProfile === 'LIST_ONLY'
				? ['BID_NOTICE_LIST']
				: [
						'BID_NOTICE_LIST',
						'LICENSE_LIMIT',
						'PARTICIPATION_REGION',
						'BASE_AMOUNT',
						...(selected.expectedGroups.some(
							(group) => group.sourceOperation !== 'GET_BID_PBLANC_LIST_INFO_CNSTWK'
						)
							? ['PURCHASE_ITEM']
							: []),
						'BID_RESULT'
					];
		if (JSON.stringify(expectedOperations) !== JSON.stringify(expected)) fail('expectedOperations');
	}
	return { collectionProfile, expectedOperations };
}
/** null·배열을 응답 객체로 받아들이지 않는다. */
function object(value: unknown, field: string): Record<string, unknown> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) fail(field);
	return value as Record<string, unknown>;
}
/** 필수 문자열의 형식·상한만 확인하며 원문은 다듬지 않는다. */
function text(value: unknown, field: string, max = 200): string {
	if (typeof value !== 'string' || !value.trim() || value.length > max) fail(field);
	return value;
}
/** JSON 숫자의 정밀도 손실과 필드별 허용 범위 초과를 거절한다. */
function integer(value: unknown, field: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max)
		fail(field);
	return value;
}
/** 누락·문자열을 false로 추측하지 않는다. */
function boolean(value: unknown, field: string): boolean {
	if (typeof value !== 'boolean') fail(field);
	return value;
}
/** 명시적 null만 부재로 인정하고 누락된 필드는 해당 파서에서 거절한다. */
function nullable<T>(
	value: unknown,
	field: string,
	parse: (value: unknown, field: string) => T
): T | null {
	return value === null ? null : parse(value, field);
}
/** 상한을 먼저 확인한 뒤 항목별 오류 위치를 유지한다. */
function array<T>(
	value: unknown,
	field: string,
	max: number,
	parse: (value: unknown, field: string) => T
): T[] {
	if (!Array.isArray(value) || value.length > max) fail(field);
	return value.map((item, index) => parse(item, `${field}[${index}]`));
}
/** UTC 달력과 나노초 형식을 검사하되 응답 시각 원문은 보존한다. */
function instant(value: unknown, field: string): string {
	const result = text(value, field, 40);
	if (coverageInstantNanos(result) === null) fail(field);
	return result;
}
function nanos(value: string): bigint {
	return coverageInstantNanos(value)!;
}
/** Long 식별자는 숫자로 변환하지 않고 유효한 십진 문자열만 수락한다. */
function id(value: unknown, field: string): string {
	if (!isRangeId(value)) fail(field);
	return value;
}
/** 복구 키는 서버가 사용하는 정규 UUID 문자열과 일치해야 한다. */
function requestKey(value: unknown, field: string): string {
	if (!isRangeRequestKey(value)) fail(field);
	return value;
}
/** 서버 계획 지문의 공개 형식만 확인하며 인증이나 재계산에 사용하지 않는다. */
function fingerprint(value: unknown, field: string): string {
	const result = text(value, field, 64);
	if (!/^[0-9a-f]{64}$/.test(result)) fail(field);
	return result;
}
/** 현재 허용한 sourceOperation·queryType 조합만 요청 범위로 인정한다. */
function group(value: unknown, field: string): RangeGroup {
	const row = object(value, field);
	const candidate = {
		sourceOperation: text(row.sourceOperation, `${field}.sourceOperation`),
		queryType: text(row.queryType, `${field}.queryType`)
	};
	try {
		return normalizeRangeGroups([candidate as RangeGroup])[0];
	} catch {
		return fail(field);
	}
}
/** 그룹 집합의 누락·중복을 거절하되 서버 응답 순서는 유지한다. */
function groups(value: unknown, field: string): RangeGroup[] {
	const result = array(value, field, 6, group);
	try {
		normalizeRangeGroups(result);
	} catch {
		fail(field);
	}
	return result;
}
/** UTC 분 단위 반개구간의 순서를 검증하고 양쪽 원문 시각을 돌려준다. */
function window(
	start: unknown,
	end: unknown,
	field: string
): { windowStart: string; windowEndExclusive: string } {
	const windowStart = instant(start, `${field}.start`);
	const windowEndExclusive = instant(end, `${field}.endExclusive`);
	if (
		nanos(windowStart) >= nanos(windowEndExclusive) ||
		nanos(windowStart) % 60_000_000_000n !== 0n ||
		nanos(windowEndExclusive) % 60_000_000_000n !== 0n
	)
		fail(field);
	return { windowStart, windowEndExclusive };
}
/** 원선택의 기간·그룹 제약을 입력 계약과 대조하되 응답 값을 정규화해 덮어쓰지 않는다. */
function selection(value: unknown, field: string): RangeSelection {
	const row = object(value, field);
	const result = {
		...window(row.windowStart, row.windowEndExclusive, field),
		expectedGroups: groups(row.expectedGroups, `${field}.expectedGroups`)
	};
	try {
		normalizeRangeSelection(result);
	} catch {
		fail(field);
	}
	return result;
}
/** 그룹별 시간 합계와 접수 당시 계수의 모순만 검산하며 완료 상태를 산출하지 않는다. */
function summary(value: unknown, selected: RangeSelection, field: string): RangeSummary {
	const row = object(value, field);
	const result: RangeSummary = {
		selectedGroupDurationSeconds: integer(
			row.selectedGroupDurationSeconds,
			`${field}.selectedGroupDurationSeconds`
		),
		acceptedGroupDurationSeconds: integer(
			row.acceptedGroupDurationSeconds,
			`${field}.acceptedGroupDurationSeconds`
		),
		excludedGroupDurationSeconds: integer(
			row.excludedGroupDurationSeconds,
			`${field}.excludedGroupDurationSeconds`
		),
		conflictingGroupDurationSeconds: integer(
			row.conflictingGroupDurationSeconds,
			`${field}.conflictingGroupDurationSeconds`
		),
		selectedIntervalCount: integer(
			row.selectedIntervalCount,
			`${field}.selectedIntervalCount`,
			1,
			6
		),
		acceptedIntervalCount: integer(
			row.acceptedIntervalCount,
			`${field}.acceptedIntervalCount`,
			0,
			10_000
		),
		excludedIntervalCount: integer(
			row.excludedIntervalCount,
			`${field}.excludedIntervalCount`,
			0,
			10_000
		),
		conflictingIntervalCount: integer(
			row.conflictingIntervalCount,
			`${field}.conflictingIntervalCount`,
			0,
			10_000
		),
		targetCount: integer(row.targetCount, `${field}.targetCount`, 0, 1000),
		selectionFullyScheduled: boolean(
			row.selectionFullyScheduled,
			`${field}.selectionFullyScheduled`
		)
	};
	const selectedSeconds =
		Number((nanos(selected.windowEndExclusive) - nanos(selected.windowStart)) / 1_000_000_000n) *
		selected.expectedGroups.length;
	if (
		result.selectedGroupDurationSeconds !== selectedSeconds ||
		result.selectedIntervalCount !== selected.expectedGroups.length ||
		result.acceptedGroupDurationSeconds +
			result.excludedGroupDurationSeconds +
			result.conflictingGroupDurationSeconds !==
			selectedSeconds ||
		result.selectionFullyScheduled !== (result.acceptedGroupDurationSeconds === selectedSeconds) ||
		(result.targetCount === 0) !== (result.acceptedGroupDurationSeconds === 0) ||
		result.selectedIntervalCount +
			result.acceptedIntervalCount +
			result.excludedIntervalCount +
			result.conflictingIntervalCount >
			10_000
	)
		fail(field);
	for (const kind of ['accepted', 'excluded', 'conflicting'] as const) {
		if ((result[`${kind}IntervalCount`] === 0) !== (result[`${kind}GroupDurationSeconds`] === 0))
			fail(field);
	}
	return result;
}
/** 구간 종류별 nullable 근거를 검증하며 알려지지 않은 enum은 정상 사유로 치환하지 않는다. */
function interval(value: unknown, field: string): RangeIntervalDto {
	const row = object(value, field);
	const bounds = window(row.start, row.endExclusive, field);
	const result = {
		group: group(row.group, `${field}.group`),
		start: bounds.windowStart,
		endExclusive: bounds.windowEndExclusive,
		kind: text(row.kind, `${field}.kind`),
		reason: nullable(row.reason, `${field}.reason`, text),
		failureCount: nullable(row.failureCount, `${field}.failureCount`, (value, path) =>
			integer(value, path, 0, 2147483647)
		),
		nextEligibleAt: nullable(row.nextEligibleAt, `${field}.nextEligibleAt`, instant),
		targetId: nullable(row.targetId, `${field}.targetId`, id),
		reservationStatus: nullable(row.reservationStatus, `${field}.reservationStatus`, text)
	};
	// 새 enum은 원문으로 보존하되, 이미 아는 정상 종류의 모순된 nullable 근거는 수락하지 않는다.
	if (
		(result.kind === 'SELECTED' || result.kind === 'ACCEPTED') &&
		[
			result.reason,
			result.failureCount,
			result.nextEligibleAt,
			result.targetId,
			result.reservationStatus
		].some((value) => value !== null)
	)
		fail(field);
	if (
		result.kind === 'EXCLUDED' &&
		(result.reason === null || result.targetId !== null || result.reservationStatus !== null)
	)
		fail(field);
	if (
		result.kind === 'CONFLICTING' &&
		(result.reason === null ||
			result.targetId === null ||
			result.reservationStatus === null ||
			result.failureCount !== null ||
			result.nextEligibleAt !== null)
	)
		fail(field);
	if (
		result.kind === 'EXCLUDED' &&
		result.reason === 'ALREADY_VERIFIED' &&
		(result.failureCount !== null || result.nextEligibleAt !== null)
	)
		fail(field);
	if (
		result.kind === 'EXCLUDED' &&
		result.reason === 'BACKOFF' &&
		(result.failureCount === null ||
			result.failureCount < 1 ||
			result.failureCount > 3 ||
			result.nextEligibleAt === null)
	)
		fail(field);
	if (
		result.kind === 'EXCLUDED' &&
		result.reason === 'NEEDS_REVIEW' &&
		(result.failureCount === null || result.failureCount < 4 || result.nextEligibleAt !== null)
	)
		fail(field);
	if (result.kind === 'EXCLUDED' && result.reason === 'RESERVED') fail(field);
	if (
		result.kind === 'CONFLICTING' &&
		(result.reason === 'ALREADY_VERIFIED' ||
			result.reason === 'BACKOFF' ||
			result.reservationStatus === 'RELEASED' ||
			(result.reservationStatus === 'HELD' && result.reason !== 'RESERVED') ||
			(result.reservationStatus === 'NEEDS_REVIEW' && result.reason !== 'NEEDS_REVIEW'))
	)
		fail(field);
	return result;
}
/** 서버 실행 단위가 한 KST 날짜 안의 실제 구간인지 확인한다. */
function target(value: unknown, field: string): RangeExecutableTarget {
	const row = object(value, field);
	const result = {
		...window(row.windowStart, row.windowEndExclusive, field),
		expectedGroups: groups(row.expectedGroups, `${field}.expectedGroups`)
	};
	const day = (time: bigint) => (time + 9n * 3600n * 1_000_000_000n) / (86_400n * 1_000_000_000n);
	if (day(nanos(result.windowStart)) !== day(nanos(result.windowEndExclusive) - 1n)) fail(field);
	return result;
}
/** 실제 단계의 필수 집계를 검산한다. 누락이나 미래 상태를 성공·0건으로 보정하지 않는다. */
function operationObservation(value: unknown, field: string) {
	const row = object(value, field);
	const result = {
		operation: text(row.operation, `${field}.operation`),
		status: text(row.status, `${field}.status`),
		sourcePayloadCount: integer(row.sourcePayloadCount, `${field}.sourcePayloadCount`),
		pendingPayloadCount: integer(row.pendingPayloadCount, `${field}.pendingPayloadCount`),
		processedPayloadCount: integer(row.processedPayloadCount, `${field}.processedPayloadCount`),
		partiallyProcessedPayloadCount: integer(
			row.partiallyProcessedPayloadCount,
			`${field}.partiallyProcessedPayloadCount`
		),
		failedPayloadCount: integer(row.failedPayloadCount, `${field}.failedPayloadCount`),
		itemCount: integer(row.itemCount, `${field}.itemCount`),
		failedItemCount: integer(row.failedItemCount, `${field}.failedItemCount`)
	};
	if (
		BigInt(result.sourcePayloadCount) !==
			BigInt(result.pendingPayloadCount) +
				BigInt(result.processedPayloadCount) +
				BigInt(result.partiallyProcessedPayloadCount) +
				BigInt(result.failedPayloadCount) ||
		result.failedItemCount > result.itemCount
	)
		fail(field);
	return result;
}
/** 알려진 대상 상태의 종료 여부와 실제 연결 ID를 검산하며 준비 전 검토 필요도 보존한다. */
function actualTarget(value: unknown, field: string): RangeTargetDto {
	const row = object(value, field);
	const result = {
		...target(value, field),
		targetId: id(row.targetId, `${field}.targetId`),
		status: text(row.status, `${field}.status`),
		queueDeadlineAt: instant(row.queueDeadlineAt, `${field}.queueDeadlineAt`),
		terminal: boolean(row.terminal, `${field}.terminal`),
		attemptId: nullable(row.attemptId, `${field}.attemptId`, id),
		runId: nullable(row.runId, `${field}.runId`, (value, path) => integer(value, path, 1)),
		operations:
			!('operations' in row) || row.operations === null
				? null
				: array(row.operations, `${field}.operations`, 20, operationObservation)
	};
	if (
		result.operations !== null &&
		(result.runId === null ||
			result.operations.length === 0 ||
			new Set(result.operations.map((item) => item.operation)).size !== result.operations.length)
	)
		fail(`${field}.operations`);
	if (result.status === 'QUEUED' && (result.terminal || result.runId !== null)) fail(field);
	if (
		['RUNNING', 'RETRY_WAIT', 'SUCCEEDED'].includes(result.status) &&
		(result.terminal !== (result.status === 'SUCCEEDED') ||
			result.attemptId === null ||
			result.runId === null)
	)
		fail(field);
	if (
		result.status === 'NEEDS_REVIEW' &&
		(!result.terminal || (result.runId !== null && result.attemptId === null))
	)
		fail(field);
	return result;
}
/** 조회 시간대는 고정 계약으로 확인하고 작업 종류·폴링 지시의 원값을 남긴다. */
function context(row: Record<string, unknown>, field: string) {
	if (row.timeZone !== 'Asia/Seoul') fail(`${field}.timeZone`);
	return {
		operation: text(row.operation, `${field}.operation`),
		timeZone: 'Asia/Seoul' as const,
		pollAfterSeconds: nullable(row.pollAfterSeconds, `${field}.pollAfterSeconds`, (value, path) =>
			integer(value, path, 1, 2147483647)
		)
	};
}
/** 다른 그룹이나 원선택 밖의 구간이 상세·계획에 섞이지 않도록 확인한다. */
function inside(item: RangeIntervalDto, selected: RangeSelection, field: string): void {
	if (
		!selected.expectedGroups.some(
			(candidate) => rangeGroupKey(candidate) === rangeGroupKey(item.group)
		) ||
		nanos(item.start) < nanos(selected.windowStart) ||
		nanos(item.endExclusive) > nanos(selected.windowEndExclusive)
	)
		fail(field);
}
/** 같은 그룹의 실제 구간만 정렬·합쳐 검산한다. 원천 인증이나 대표 상태를 새로 계산하지 않는다. */
function signatures(
	items: RangeIntervalDto[],
	selected: RangeSelection,
	field: string
): Map<string, string> {
	items.forEach((item) => inside(item, selected, field));
	return new Map(
		selected.expectedGroups.map((key) => {
			const sorted = items
				.filter((item) => rangeGroupKey(item.group) === rangeGroupKey(key))
				.map((item) => [nanos(item.start), nanos(item.endExclusive)])
				.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
			const merged: bigint[][] = [];
			for (const current of sorted) {
				const previous = merged.at(-1);
				if (previous && previous[1] > current[0]) fail(field);
				if (previous && previous[1] === current[0]) previous[1] = current[1];
				else merged.push(current);
			}
			return [rangeGroupKey(key), merged.map(([start, end]) => `${start}/${end}`).join(',')];
		})
	);
}
/** 실행 대상을 그룹별 비교 구간으로만 펼친다. 가상 run이나 저장 근거를 생성하지 않는다. */
function targetIntervals(targets: RangeExecutableTarget[]): RangeIntervalDto[] {
	return targets.flatMap((item) =>
		item.expectedGroups.map((group) => ({
			group,
			start: item.windowStart,
			endExclusive: item.windowEndExclusive,
			kind: 'ACCEPTED',
			reason: null,
			failureCount: null,
			nextEligibleAt: null,
			targetId: null,
			reservationStatus: null
		}))
	);
}
/** 전체 preview의 원선택·판정 분할·실행 구간만 대조한다. 페이지화된 상세에는 적용하지 않는다. */
function validatePreviewPlan(result: RangePreviewDto): void {
	const arrays = [
		result.selectedIntervals,
		result.acceptedIntervals,
		result.excludedIntervals,
		result.conflictingIntervals
	];
	if (arrays.reduce((sum, items) => sum + items.length, 0) > 10_000) fail('preview.intervals');
	const kinds = ['SELECTED', 'ACCEPTED', 'EXCLUDED', 'CONFLICTING'] as const;
	const prefixes = ['selected', 'accepted', 'excluded', 'conflicting'] as const;
	arrays.forEach((items, index) => {
		if (
			items.some(
				(item) =>
					rangeIntervalKinds.includes(item.kind as (typeof kinds)[number]) &&
					item.kind !== kinds[index]
			)
		)
			fail('preview.kind');
		const seconds = items.reduce(
			(sum, item) => sum + Number((nanos(item.endExclusive) - nanos(item.start)) / 1_000_000_000n),
			0
		);
		if (
			items.length !== result.summary[`${prefixes[index]}IntervalCount`] ||
			seconds !== result.summary[`${prefixes[index]}GroupDurationSeconds`]
		)
			fail('preview.summary');
	});
	const selected = result.normalizedSelection;
	const full = `${nanos(selected.windowStart)}/${nanos(selected.windowEndExclusive)}`;
	for (const items of [result.selectedIntervals, arrays.slice(1).flat()]) {
		if (
			[...signatures(items, selected, 'preview.partition').values()].some((value) => value !== full)
		)
			fail('preview.partition');
	}
	const accepted = signatures(result.acceptedIntervals, selected, 'preview.accepted');
	const executable = signatures(
		targetIntervals(result.executableTargets),
		selected,
		'preview.targets'
	);
	if (
		result.executableTargets.length !== result.summary.targetCount ||
		[...accepted].some(([key, value]) => executable.get(key) !== value)
	)
		fail('preview.targets');
	const targetKeys = result.executableTargets.map(
		(item) => `${nanos(item.windowStart)}/${nanos(item.windowEndExclusive)}`
	);
	if (new Set(targetKeys).size !== targetKeys.length) fail('preview.targets');
	if (
		rangeModes.includes(result.mode as 'MISSING_ONLY' | 'FORCE') &&
		result.forceConfirmationRequired !== (result.mode === 'FORCE')
	)
		fail('preview.forceConfirmationRequired');
	if (
		result.noAction &&
		(result.mode === 'FORCE' ||
			result.summary.targetCount !== 0 ||
			result.summary.conflictingGroupDurationSeconds !== 0 ||
			result.excludedIntervals.some(
				(item) =>
					item.reason !== null &&
					rangeIntervalReasons.includes(item.reason as (typeof rangeIntervalReasons)[number]) &&
					item.reason !== 'ALREADY_VERIFIED'
			))
	)
		fail('preview.noAction');
}
/** 원문 시각의 나노초와 서버 상태를 보존하고 완전한 확인 계획만 수락한다. */
export function parseRangePreview(value: unknown): RangePreviewDto {
	const row = object(value, 'preview');
	const arrays = [
		'selectedIntervals',
		'acceptedIntervals',
		'excludedIntervals',
		'conflictingIntervals'
	].map((key) => row[key]);
	if (
		arrays.some((items) => !Array.isArray(items)) ||
		arrays.reduce<number>((sum, items) => sum + (items as unknown[]).length, 0) > 10_000
	)
		fail('preview.intervals');
	const selected = selection(row.normalizedSelection, 'preview.normalizedSelection');
	const previewedAt = instant(row.previewedAt, 'preview.previewedAt');
	const expiresAt = instant(row.expiresAt, 'preview.expiresAt');
	if (
		nanos(expiresAt) - nanos(previewedAt) !== 120_000_000_000n ||
		nanos(selected.windowEndExclusive) > nanos(previewedAt)
	)
		fail('preview.time');
	const result = {
		...context(row, 'preview'),
		...collectionPlan(row, selected),
		previewedAt,
		expiresAt,
		stateFingerprint: fingerprint(row.stateFingerprint, 'preview.stateFingerprint'),
		normalizedSelection: selected,
		mode: text(row.mode, 'preview.mode'),
		pageSize: integer(row.pageSize, 'preview.pageSize', 1, 1000),
		summary: summary(row.summary, selected, 'preview.summary'),
		selectedIntervals: array(row.selectedIntervals, 'preview.selectedIntervals', 10_000, interval),
		acceptedIntervals: array(row.acceptedIntervals, 'preview.acceptedIntervals', 10_000, interval),
		executableTargets: array(row.executableTargets, 'preview.executableTargets', 1000, target),
		excludedIntervals: array(row.excludedIntervals, 'preview.excludedIntervals', 10_000, interval),
		conflictingIntervals: array(
			row.conflictingIntervals,
			'preview.conflictingIntervals',
			10_000,
			interval
		),
		forceConfirmationRequired: boolean(
			row.forceConfirmationRequired,
			'preview.forceConfirmationRequired'
		),
		noAction: boolean(row.noAction, 'preview.noAction')
	};
	validatePreviewPlan(result);
	return result;
}
/** 접수 계획은 보존하고 서버 전체 활성 대상 수와 알려진 요청 종료 상태의 모순을 거절한다. */
export function parseRangeRequest(value: unknown): RangeRequestDto {
	const row = object(value, 'request');
	const selected = selection(row.normalizedSelection, 'request.normalizedSelection');
	const result = {
		...context(row, 'request'),
		...collectionPlan(row, selected),
		requestId: id(row.requestId, 'request.requestId'),
		requestKey: requestKey(row.requestKey, 'request.requestKey'),
		status: text(row.status, 'request.status'),
		terminal: boolean(row.terminal, 'request.terminal'),
		activeTargetCount: integer(row.activeTargetCount, 'request.activeTargetCount'),
		acceptedAt: instant(row.acceptedAt, 'request.acceptedAt'),
		actor: text(row.actor, 'request.actor'),
		normalizedSelection: selected,
		mode: text(row.mode, 'request.mode'),
		pageSize: integer(row.pageSize, 'request.pageSize', 1, 1000),
		reason: text(row.reason, 'request.reason', 500),
		forceConfirmed: boolean(row.forceConfirmed, 'request.forceConfirmed'),
		summary: summary(row.summary, selected, 'request.summary')
	};
	if (nanos(selected.windowEndExclusive) > nanos(result.acceptedAt)) fail('request.acceptedAt');
	if (result.activeTargetCount > result.summary.targetCount) fail('request.activeTargetCount');
	if (
		rangeModes.includes(result.mode as 'MISSING_ONLY' | 'FORCE') &&
		result.forceConfirmed !== (result.mode === 'FORCE')
	)
		fail('request.forceConfirmed');
	if (
		result.status === 'NO_ACTION' &&
		(!result.terminal ||
			result.activeTargetCount !== 0 ||
			result.mode === 'FORCE' ||
			result.summary.targetCount !== 0 ||
			result.summary.conflictingGroupDurationSeconds !== 0 ||
			result.pollAfterSeconds !== null)
	)
		fail('request.NO_ACTION');
	if (
		result.status === 'ACCEPTED' &&
		(result.terminal !== (result.activeTargetCount === 0) ||
			result.summary.targetCount === 0 ||
			(result.terminal && result.pollAfterSeconds !== null))
	)
		fail('request.ACCEPTED');
	return result;
}
/** 독립 페이지의 항목·전체 수를 검산하며 범위 밖 페이지의 빈 배열은 그대로 인정한다. */
function page<T>(
	value: unknown,
	field: string,
	parse: (value: unknown, field: string) => T
): RangePageDto<T> {
	const row = object(value, field);
	const result = {
		items: array(row.items, `${field}.items`, 100, parse),
		page: integer(row.page, `${field}.page`),
		size: integer(row.size, `${field}.size`, 1, 100),
		totalElements: integer(row.totalElements, `${field}.totalElements`),
		totalPages: integer(row.totalPages, `${field}.totalPages`)
	};
	try {
		validateRangePage(result);
	} catch {
		fail(field);
	}
	if (
		result.totalPages !==
			Number((BigInt(result.totalElements) + BigInt(result.size) - 1n) / BigInt(result.size)) ||
		result.items.length !==
			Math.min(result.size, Math.max(0, result.totalElements - result.page * result.size))
	)
		fail(field);
	return result;
}
/** 같은 목록 페이지의 요청 ID·복구 키 중복을 거절한다. */
export function parseRangeRequestPage(value: unknown): RangePageDto<RangeRequestDto> {
	const result = page(value, 'requests', parseRangeRequest);
	if (
		new Set(result.items.map((item) => item.requestId)).size !== result.items.length ||
		new Set(result.items.map((item) => item.requestKey)).size !== result.items.length
	)
		fail('requests.duplicates');
	return result;
}
/** 보이는 target·구간 페이지만 접수 원선택과 대조하며, 없는 페이지를 0이나 전체 완료로 추정하지 않는다. */
export function parseRangeRequestDetail(value: unknown): RangeRequestDetailDto {
	const row = object(value, 'detail');
	const result = {
		request: parseRangeRequest(row.request),
		targets: page(row.targets, 'targets', actualTarget),
		intervals: page(row.intervals, 'intervals', interval)
	};
	const selected = result.request.normalizedSelection;
	const counts = result.request.summary;
	if (
		result.targets.totalElements !== counts.targetCount ||
		result.intervals.totalElements !==
			counts.selectedIntervalCount +
				counts.acceptedIntervalCount +
				counts.excludedIntervalCount +
				counts.conflictingIntervalCount
	)
		fail('detail.totals');
	// 보이는 알려진 대상은 전체 집계의 하한만 검산한다. 페이지 밖 상태나 미래 enum은 추정하지 않는다.
	if (
		result.targets.items.filter((item) => ['QUEUED', 'RUNNING', 'RETRY_WAIT'].includes(item.status))
			.length > result.request.activeTargetCount ||
		result.targets.items.filter((item) => ['SUCCEEDED', 'NEEDS_REVIEW'].includes(item.status))
			.length >
			counts.targetCount - result.request.activeTargetCount
	)
		fail('detail.activeTargetCount');
	if (
		new Set(result.targets.items.map((item) => item.targetId)).size !== result.targets.items.length
	)
		fail('targets.duplicates');
	signatures(targetIntervals(result.targets.items), selected, 'targets');
	result.targets.items.forEach((item) => {
		if (
			item.operations != null &&
			item.operations.every((operation) =>
				rangeExpectedOperations.includes(
					operation.operation as (typeof rangeExpectedOperations)[number]
				)
			) &&
			['LIST_ONLY', 'LIST_WITH_DETAILS'].includes(result.request.collectionProfile)
		) {
			// 한 요청 안에서도 대상별 업무가 다르므로 공사 대상에 구매품목 단계를 강제하지 않는다.
			const expected =
				result.request.collectionProfile === 'LIST_ONLY'
					? ['BID_NOTICE_LIST']
					: rangeExpectedOperations.filter(
							(operation) =>
								operation !== 'PURCHASE_ITEM' ||
								item.expectedGroups.some(
									(group) => group.sourceOperation !== 'GET_BID_PBLANC_LIST_INFO_CNSTWK'
								)
						);
			if (
				item.operations.length !== expected.length ||
				item.operations.some((operation) => !expected.includes(operation.operation))
			)
				fail('targets.operations');
		}
		if (nanos(item.queueDeadlineAt) <= nanos(result.request.acceptedAt))
			fail('targets.queueDeadlineAt');
	});
	result.intervals.items.forEach((item) => inside(item, selected, 'intervals'));
	for (const kinds of [['SELECTED'], ['ACCEPTED', 'EXCLUDED', 'CONFLICTING']]) {
		signatures(
			result.intervals.items.filter((item) => kinds.includes(item.kind)),
			selected,
			'intervals.overlap'
		);
	}
	return result;
}
