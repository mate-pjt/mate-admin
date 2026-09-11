import type { RangeDetailQuery, RangePageQuery } from './range-collection';
import { RangeInputError } from './range-collection-error';
import { isRangeRequestKey } from './range-collection-input';

export interface RangeListUrlQuery extends RangePageQuery {
	recoveryKey?: string;
}
/** 서버의 32비트 offset 상한을 지키며 빈 페이지와 유효하지 않은 페이지를 구분한다. */
export function validateRangePage(query: RangePageQuery): void {
	if (
		!Number.isInteger(query.page) ||
		query.page < 0 ||
		!Number.isInteger(query.size) ||
		query.size < 1 ||
		query.size > 100 ||
		query.page * query.size > 2147483647
	)
		throw new RangeInputError('pagination');
}
/** 공유 URL에서 허용된 키만 받고 중복·빈 값을 기본값으로 덮어쓰지 않는다. */
function validateKeys(params: URLSearchParams, allowed: string[]): void {
	for (const key of params.keys())
		if (!allowed.includes(key) || params.getAll(key).length !== 1)
			throw new RangeInputError('query');
}
/** 없는 query만 기본값을 적용하고 비정규 숫자·빈 문자열은 명시적 입력 오류로 남긴다. */
function integer(params: URLSearchParams, key: string, fallback: number): number {
	if (!params.has(key)) return fallback;
	const value = params.get(key)!;
	if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value)))
		throw new RangeInputError(key);
	return Number(value);
}
/** 복구 UUID만 URL에 허용한다. 본문 없는 재진입에서 재POST할 정보를 만들지 않는다. */
export function parseRangeListQuery(params: URLSearchParams): RangeListUrlQuery {
	validateKeys(params, ['page', 'size', 'recoveryKey']);
	const result: RangeListUrlQuery = {
		page: integer(params, 'page', 0),
		size: integer(params, 'size', 20)
	};
	validateRangePage(result);
	if (params.has('recoveryKey')) {
		const key = params.get('recoveryKey');
		if (!isRangeRequestKey(key)) throw new RangeInputError('recoveryKey');
		result.recoveryKey = key;
	}
	return result;
}
/** 대상과 접수 구간의 독립 페이지를 같은 URL에서 검증한다. */
export function parseRangeDetailQuery(params: URLSearchParams): RangeDetailQuery {
	validateKeys(params, ['targetPage', 'targetSize', 'intervalPage', 'intervalSize']);
	const result = {
		targetPage: integer(params, 'targetPage', 0),
		targetSize: integer(params, 'targetSize', 20),
		intervalPage: integer(params, 'intervalPage', 0),
		intervalSize: integer(params, 'intervalSize', 20)
	};
	validateRangePage({ page: result.targetPage, size: result.targetSize });
	validateRangePage({ page: result.intervalPage, size: result.intervalSize });
	return result;
}
/** URL에는 승인된 페이지·UUID만 기록하며 입력 객체의 다른 값을 복사하지 않는다. */
export function serializeRangeListQuery(query: RangeListUrlQuery): URLSearchParams {
	const params = new URLSearchParams({ page: String(query.page), size: String(query.size) });
	if (query.recoveryKey !== undefined) params.set('recoveryKey', query.recoveryKey);
	parseRangeListQuery(params);
	return params;
}
/** 상세 조회의 두 페이지 크기·번호를 각각 전달한다. */
export function serializeRangeDetailQuery(query: RangeDetailQuery): URLSearchParams {
	const params = new URLSearchParams({
		targetPage: String(query.targetPage),
		targetSize: String(query.targetSize),
		intervalPage: String(query.intervalPage),
		intervalSize: String(query.intervalSize)
	});
	parseRangeDetailQuery(params);
	return params;
}
