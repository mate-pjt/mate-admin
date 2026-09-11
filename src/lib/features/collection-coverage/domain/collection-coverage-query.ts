import {
	businessTypes,
	queryTypes,
	sourceOperations,
	type CoverageBusinessType,
	type CoverageGroupKey
} from './collection-coverage';
import { CoverageQueryError } from './collection-coverage-error';

export interface CoverageRangeQuery {
	startDate: string;
	endDate: string;
	businessType?: CoverageBusinessType;
}
export interface CoverageDayQuery {
	date: string;
	businessType?: CoverageBusinessType;
}
export interface CoverageUrlQuery extends CoverageRangeQuery {
	date?: string;
}

/** ISO 날짜의 실제 달력 유효성과 서버가 허용한 연도 범위를 확인한다. */
export function isCoverageDate(value: unknown): value is string {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const year = Number(value.slice(0, 4));
	const time = Date.parse(`${value}T00:00:00Z`);
	return (
		year >= 2000 &&
		year <= 9998 &&
		Number.isFinite(time) &&
		new Date(time).toISOString().slice(0, 10) === value
	);
}

/** UTC 원문의 최대 나노초 정밀도를 유지해 끝점 비교에서도 소수초를 버리지 않는다. */
export function coverageInstantNanos(value: string): bigint | null {
	const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(value);
	if (!match) return null;
	const millis = Date.parse(`${match[1]}Z`);
	if (!Number.isFinite(millis) || new Date(millis).toISOString() !== `${match[1]}.000Z`)
		return null;
	return BigInt(millis) * 1_000_000n + BigInt((match[2] ?? '').padEnd(9, '0'));
}

/** KST 자정을 UTC 반개구간의 시작으로 계산하며 브라우저 현지 시간대를 사용하지 않는다. */
export function coverageDayStartNanos(date: string): bigint {
	if (!isCoverageDate(date)) throw new CoverageQueryError();
	return BigInt(Date.parse(`${date}T00:00:00+09:00`)) * 1_000_000n;
}

/** 요청한 업무에 해당하는 등록·변경 그룹만 응답에 허용한다. */
export function expectedCoverageGroups(businessType?: CoverageBusinessType): CoverageGroupKey[] {
	return (businessType ? [businessType] : businessTypes).flatMap((business) =>
		queryTypes.map((queryType) => ({ sourceOperation: sourceOperations[business], queryType }))
	);
}

/** 역전·초과 범위와 지원하지 않는 업무는 요청 전에 거절한다. 기본 범위를 임의 생성하지 않는다. */
export function validateCoverageRangeQuery(query: CoverageRangeQuery): void {
	if (
		!isCoverageDate(query.startDate) ||
		!isCoverageDate(query.endDate) ||
		(query.businessType !== undefined && !businessTypes.includes(query.businessType))
	)
		throw new CoverageQueryError();
	const days = (Date.parse(query.endDate) - Date.parse(query.startDate)) / 86_400_000;
	if (days < 0 || days > 92) throw new CoverageQueryError();
}

/** 공유 URL의 누락·중복·빈 필터를 거절하고 선택 날짜도 조회 범위 안에 유지한다. */
export function parseCoverageUrlQuery(params: URLSearchParams): CoverageUrlQuery {
	for (const key of ['startDate', 'endDate', 'businessType', 'date']) {
		if (params.getAll(key).length > 1) throw new CoverageQueryError();
	}
	const query: CoverageUrlQuery = {
		startDate: params.get('startDate') ?? '',
		endDate: params.get('endDate') ?? '',
		...(params.has('businessType')
			? { businessType: params.get('businessType') as CoverageBusinessType }
			: {}),
		...(params.has('date') ? { date: params.get('date')! } : {})
	};
	validateCoverageRangeQuery(query);
	if (
		query.date !== undefined &&
		(!isCoverageDate(query.date) || query.date < query.startDate || query.date > query.endDate)
	)
		throw new CoverageQueryError();
	return query;
}

/** 검증된 선택을 안정적인 URL 순서로 직렬화한다. 표시 날짜는 API 필터와 별개다. */
export function serializeCoverageUrlQuery(query: CoverageUrlQuery): URLSearchParams {
	const params = new URLSearchParams({ startDate: query.startDate, endDate: query.endDate });
	if (query.businessType !== undefined) params.set('businessType', query.businessType);
	if (query.date !== undefined) params.set('date', query.date);
	parseCoverageUrlQuery(params);
	return params;
}
