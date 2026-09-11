import { describe, expect, it } from 'vitest';
import {
	parseRangeDetailQuery,
	parseRangeListQuery,
	serializeRangeDetailQuery,
	serializeRangeListQuery,
	validateRangePage
} from './range-collection-query';
import { RangeInputError } from './range-collection-error';

const key = '12345678-1234-1234-1234-123456789abc';
describe('range request URL boundaries', () => {
	it('uses exact controller defaults and independent detail pagination', () => {
		expect(parseRangeListQuery(new URLSearchParams())).toEqual({ page: 0, size: 20 });
		expect(parseRangeDetailQuery(new URLSearchParams())).toEqual({
			targetPage: 0,
			targetSize: 20,
			intervalPage: 0,
			intervalSize: 20
		});
		const query = { targetPage: 2, targetSize: 10, intervalPage: 3, intervalSize: 100 };
		expect(parseRangeDetailQuery(serializeRangeDetailQuery(query))).toEqual(query);
	});
	it('round trips only the approved UUID and page selection', () => {
		const query = { page: 2, size: 100, recoveryKey: key };
		expect(parseRangeListQuery(serializeRangeListQuery(query))).toEqual(query);
		expect(
			serializeRangeListQuery({
				...query,
				reason: 'private',
				preview: 'private'
			} as typeof query).toString()
		).toBe(`page=2&size=100&recoveryKey=${key}`);
	});
	it.each([
		'page=',
		'size=0',
		'size=101',
		'page=-1',
		'page=1.5',
		'page=1e3',
		'page=01',
		'page=0&page=1',
		'recoveryKey=',
		'recoveryKey=UPPER',
		`recoveryKey=${key}&recoveryKey=${key}`,
		'reason=private',
		'preview=private',
		'body=private',
		'actor=private'
	])('rejects unknown, empty or duplicate URL input %s', (query) => {
		expect(() => parseRangeListQuery(new URLSearchParams(query))).toThrow(RangeInputError);
	});
	it('does not allow list recovery keys or duplicate independent paging in a detail URL', () => {
		expect(() => parseRangeDetailQuery(new URLSearchParams(`recoveryKey=${key}`))).toThrow(
			RangeInputError
		);
		expect(() => parseRangeDetailQuery(new URLSearchParams('targetPage=0&targetPage=1'))).toThrow(
			RangeInputError
		);
	});
	it('matches server Int offset limit exactly', () => {
		expect(() => validateRangePage({ page: 2147483647, size: 1 })).not.toThrow();
		expect(() => validateRangePage({ page: 2147483647, size: 2 })).toThrow(RangeInputError);
		expect(() => validateRangePage({ page: Number.MAX_SAFE_INTEGER + 1, size: 1 })).toThrow(
			RangeInputError
		);
	});
});
