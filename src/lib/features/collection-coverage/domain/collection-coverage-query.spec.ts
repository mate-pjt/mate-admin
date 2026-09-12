import { describe, expect, it } from 'vitest';
import {
	coverageDayStartNanos,
	coverageInstantNanos,
	expectedCoverageGroups,
	isCoverageDate,
	parseCoverageUrlQuery,
	serializeCoverageUrlQuery,
	validateCoverageRangeQuery
} from './collection-coverage-query';
import { CoverageQueryError } from './collection-coverage-error';

describe('coverage dates and URL selection', () => {
	it.each(['2024-02-29', '2000-01-01', '9998-12-31'])('accepts real date %s', (date) => {
		expect(isCoverageDate(date)).toBe(true);
	});
	it.each([
		'2026-02-29',
		'2026-04-31',
		'1999-12-31',
		'9999-01-01',
		'2026-1-01',
		'',
		'2026-01-01T00:00:00Z'
	])('rejects invalid date %s', (date) => {
		expect(isCoverageDate(date)).toBe(false);
	});
	it('preserves the exact nanosecond and uses KST midnight regardless of host zone', () => {
		expect(coverageDayStartNanos('2026-09-10')).toBe(coverageInstantNanos('2026-09-09T15:00:00Z'));
		expect(
			coverageInstantNanos('2026-09-09T15:00:00.000000002Z')! -
				coverageInstantNanos('2026-09-09T15:00:00.000000001Z')!
		).toBe(1n);
	});
	it('allows inclusive 93 days but rejects 94 days and reversed selection', () => {
		expect(() =>
			validateCoverageRangeQuery({ startDate: '2026-01-01', endDate: '2026-04-03' })
		).not.toThrow();
		expect(() =>
			validateCoverageRangeQuery({ startDate: '2026-01-01', endDate: '2026-04-04' })
		).toThrow(CoverageQueryError);
		expect(() =>
			validateCoverageRangeQuery({ startDate: '2026-02-01', endDate: '2026-01-01' })
		).toThrow(CoverageQueryError);
	});
	it('roundtrips explicit date and business in a stable URL', () => {
		const query = {
			startDate: '2024-02-28',
			endDate: '2024-03-01',
			date: '2024-02-29',
			businessType: 'GOODS' as const
		};
		expect(parseCoverageUrlQuery(serializeCoverageUrlQuery(query))).toEqual(query);
		expect(serializeCoverageUrlQuery(query).toString()).toBe(
			'startDate=2024-02-28&endDate=2024-03-01&businessType=GOODS&date=2024-02-29'
		);
	});
	it.each([
		'',
		'startDate=2026-09-10',
		'startDate=2026-09-10&endDate=2026-09-10&businessType=',
		'startDate=2026-09-10&endDate=2026-09-10&businessType=UNKNOWN',
		'startDate=2026-09-10&endDate=2026-09-10&date=2026-09-11',
		'startDate=2026-09-10&startDate=2026-09-10&endDate=2026-09-10'
	])('rejects invalid URL %s without widening to all businesses', (params) => {
		expect(() => parseCoverageUrlQuery(new URLSearchParams(params))).toThrow(CoverageQueryError);
	});
	it('keeps registered and changed selection separate for each of three supported businesses', () => {
		expect(expectedCoverageGroups()).toHaveLength(6);
		expect(expectedCoverageGroups('SERVICE')).toEqual([
			{ sourceOperation: 'GET_BID_PBLANC_LIST_INFO_SERVC', queryType: 'REGISTERED_AT' },
			{ sourceOperation: 'GET_BID_PBLANC_LIST_INFO_SERVC', queryType: 'CHANGED_AT' }
		]);
	});
});
