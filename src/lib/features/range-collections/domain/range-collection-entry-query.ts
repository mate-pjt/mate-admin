import type { RangePageQuery, RangeSelection } from './range-collection';
import { RangeInputError } from './range-collection-error';
import {
	isRangeRequestKey,
	normalizeRangeGroups,
	rangeGroupKey,
	rangeInstantNanos
} from './range-collection-input';
import { parseRangeListQuery, serializeRangeListQuery } from './range-collection-query';

export type RangeEntry =
	| { kind: 'blank' }
	| { kind: 'recovery'; requestKey: string }
	| { kind: 'selection'; selection: RangeSelection };
const keys = ['page', 'size', 'from', 'to', 'groups', 'recoveryKey'];
const minimum = rangeInstantNanos('1999-12-31T15:00:00Z');
const maximum = rangeInstantNanos('9998-12-31T15:00:00Z');

/** 업무 본문을 query로 받지 않고 각 공개 키가 최대 한 번만 오는지 확인한다. */
function validateKeys(params: URLSearchParams) {
	for (const key of params.keys())
		if (!keys.includes(key) || params.getAll(key).length !== 1)
			throw new RangeInputError('entry.query');
}
/** KST 지원 연도 안의 UTC 분 원문을 확인하고 동등한 0 소수초만 정규화한다. */
function entryInstant(value: string): string {
	const nanos = rangeInstantNanos(value);
	if (nanos < minimum || nanos >= maximum || nanos % 60_000_000_000n !== 0n)
		throw new RangeInputError('entry.instant');
	return value.replace(/\.0+Z$/, 'Z');
}
/** 입력 전달과 복구 키를 서로 배타적으로 해석한다. 기간 정책 초과는 원입력을 잘라내지 않는다. */
export function parseRangeEntry(params: URLSearchParams): RangeEntry {
	validateKeys(params);
	const selectionKeys = ['from', 'to', 'groups'];
	const count = selectionKeys.filter((key) => params.has(key)).length;
	if (params.has('recoveryKey')) {
		const requestKey = params.get('recoveryKey');
		if (count !== 0 || !isRangeRequestKey(requestKey))
			throw new RangeInputError('entry.recoveryKey');
		return { kind: 'recovery', requestKey };
	}
	if (count === 0) return { kind: 'blank' };
	if (count !== 3) throw new RangeInputError('entry.selection');
	const windowStart = entryInstant(params.get('from')!);
	const windowEndExclusive = entryInstant(params.get('to')!);
	if (rangeInstantNanos(windowStart) >= rangeInstantNanos(windowEndExclusive))
		throw new RangeInputError('entry.window');
	const tokens = params.get('groups')!.split(',');
	const groups = tokens.map((token) => {
		const parts = token.split('/');
		if (parts.length !== 2) throw new RangeInputError('entry.groups');
		return { sourceOperation: parts[0], queryType: parts[1] };
	});
	const expectedGroups = normalizeRangeGroups(groups as RangeSelection['expectedGroups']);
	return { kind: 'selection', selection: { windowStart, windowEndExclusive, expectedGroups } };
}
/** 목록 페이지 오류를 입력 context와 별도로 다룰 수 있게 페이지 부분만 검증한다. */
export function parseRangeEntryPage(params: URLSearchParams): RangePageQuery {
	validateKeys(params);
	const paging = new URLSearchParams();
	for (const key of ['page', 'size']) if (params.has(key)) paging.set(key, params.get(key)!);
	return parseRangeListQuery(paging);
}
/** 공개 entry와 페이지 필드만 직렬화하고 다시 검증하여 사유·미리보기 필드를 복사하지 않는다. */
export function serializeRangeEntryQuery(
	query: RangePageQuery,
	entry: RangeEntry
): URLSearchParams {
	const params = serializeRangeListQuery({ page: query.page, size: query.size });
	if (entry.kind === 'recovery') params.set('recoveryKey', entry.requestKey);
	if (entry.kind === 'selection') {
		params.set('from', entry.selection.windowStart);
		params.set('to', entry.selection.windowEndExclusive);
		params.set(
			'groups',
			normalizeRangeGroups(entry.selection.expectedGroups).map(rangeGroupKey).join(',')
		);
	}
	parseRangeEntry(params);
	return params;
}
/** 목록 페이징과 그룹 순서만 달라진 탐색을 새 폼 입력으로 오인하지 않는다. */
export function rangeEntryIdentity(entry: RangeEntry | null): string {
	if (entry === null) return 'invalid';
	if (entry.kind !== 'selection') return JSON.stringify(entry);
	return JSON.stringify({
		...entry,
		selection: {
			...entry.selection,
			expectedGroups: normalizeRangeGroups(entry.selection.expectedGroups)
		}
	});
}
