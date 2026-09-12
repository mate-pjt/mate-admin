import {
	coverageInstantNanos,
	expectedCoverageGroups
} from '$lib/features/collection-coverage/domain/collection-coverage-query';
import { RangeInputError } from './range-collection-error';
import {
	rangeModes,
	rangeCollectionProfiles,
	type RangeCreateInput,
	type RangeGroup,
	type RangePreviewInput,
	type RangeSelection
} from './range-collection';

const minute = 60_000_000_000n;
const minimum = coverageInstantNanos('1999-12-31T15:00:00Z')!;
const maximum = coverageInstantNanos('9998-12-31T15:00:00Z')!;
const allowedGroups = new Set(expectedCoverageGroups().map(rangeGroupKey));

export function rangeGroupKey(group: RangeGroup): string {
	return `${group.sourceOperation}/${group.queryType}`;
}
/** 서버 정규 UUID와 같은 소문자 표기만 허용하며 임의 버전 제한은 추가하지 않는다. */
export function isRangeRequestKey(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
	);
}
/** Long 상한은 BigInt로 비교하여 안전한 문자열 ID의 정밀도를 유지한다. */
export function isRangeId(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		/^[1-9]\d{0,18}$/.test(value) &&
		BigInt(value) <= 9223372036854775807n
	);
}
/** 잘못된 시각을 절삭하지 않고 UTC 원문 정밀도로 비교한다. 날짜 경계는 브라우저 시간대와 무관하다. */
export function rangeInstantNanos(value: string): bigint {
	if (typeof value !== 'string') throw new RangeInputError('instant');
	const nanos = coverageInstantNanos(value);
	if (nanos === null) throw new RangeInputError('instant');
	return nanos;
}
/** 같은 그룹의 중복을 조용히 제거하지 않으며, 검증 후 안정된 순서의 새 배열만 반환한다. */
export function normalizeRangeGroups(groups: RangeGroup[]): RangeGroup[] {
	if (!Array.isArray(groups) || groups.length < 1 || groups.length > 6)
		throw new RangeInputError('expectedGroups');
	const keys = groups.map((group) => group && rangeGroupKey(group));
	if (keys.some((key) => !allowedGroups.has(key)) || new Set(keys).size !== keys.length)
		throw new RangeInputError('expectedGroups');
	return groups
		.map((group) => ({ sourceOperation: group.sourceOperation, queryType: group.queryType }))
		.sort((a, b) => rangeGroupKey(a).localeCompare(rangeGroupKey(b)));
}
/** 서버 계약의 범위·분 경계를 검증하고 동등한 UTC 표기를 정규화한다. 과거 여부는 서버가 최종 판정한다. */
export function normalizeRangeSelection(
	selection: RangeSelection,
	serverAsOf?: string
): RangeSelection {
	const start = rangeInstantNanos(selection.windowStart);
	const end = rangeInstantNanos(selection.windowEndExclusive);
	if (
		start < minimum ||
		end >= maximum ||
		start >= end ||
		start % minute !== 0n ||
		end % minute !== 0n ||
		end - start > 31n * 86_400n * 1_000_000_000n ||
		(serverAsOf !== undefined && end > rangeInstantNanos(serverAsOf))
	)
		throw new RangeInputError('selection');
	return {
		windowStart: selection.windowStart.replace(/\.0+Z$/, 'Z'),
		windowEndExclusive: selection.windowEndExclusive.replace(/\.0+Z$/, 'Z'),
		expectedGroups: normalizeRangeGroups(selection.expectedGroups)
	};
}
/** 상세 포함은 명시적 FORCE에서만 허용하며 목록 기본값과 선택·페이지 크기를 보존한다. */
export function normalizeRangePreviewInput(input: RangePreviewInput): RangePreviewInput {
	if (
		!rangeModes.includes(input.mode) ||
		!Number.isInteger(input.pageSize) ||
		input.pageSize < 1 ||
		input.pageSize > 1000
	)
		throw new RangeInputError('mode/pageSize');
	if (
		input.collectionProfile !== undefined &&
		(!rangeCollectionProfiles.includes(input.collectionProfile) ||
			(input.collectionProfile === 'LIST_WITH_DETAILS' && input.mode !== 'FORCE'))
	)
		throw new RangeInputError('collectionProfile');
	return {
		selection: normalizeRangeSelection(input.selection),
		mode: input.mode,
		pageSize: input.pageSize,
		...(input.collectionProfile === undefined ? {} : { collectionProfile: input.collectionProfile })
	};
}
/** 접수 본문을 명시 필드로만 만든다. 이미 보낸 키 복구를 막지 않도록 preview의 현재 만료 여부는 검사하지 않는다. */
export function normalizeRangeCreateInput(input: RangeCreateInput): RangeCreateInput {
	const preview = normalizeRangePreviewInput(input);
	if (!isRangeRequestKey(input.requestKey)) throw new RangeInputError('requestKey');
	if (typeof input.reason !== 'string' || input.reason.length > 500 || !input.reason.trim())
		throw new RangeInputError('reason');
	if (
		typeof input.forceConfirmed !== 'boolean' ||
		input.forceConfirmed !== (input.mode === 'FORCE')
	)
		throw new RangeInputError('forceConfirmed');
	rangeInstantNanos(input.preview.previewedAt);
	if (!/^[0-9a-f]{64}$/.test(input.preview.stateFingerprint))
		throw new RangeInputError('stateFingerprint');
	return {
		...preview,
		requestKey: input.requestKey,
		reason: input.reason.trim(),
		forceConfirmed: input.forceConfirmed,
		preview: {
			previewedAt: input.preview.previewedAt,
			stateFingerprint: input.preview.stateFingerprint
		}
	};
}
