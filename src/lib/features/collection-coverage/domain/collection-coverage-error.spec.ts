import { describe, expect, it } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import {
	CoverageContractError,
	CoverageQueryError,
	toCoverageReadError
} from './collection-coverage-error';

describe('coverage read errors', () => {
	it.each([
		[401, 'unauthenticated'],
		[403, 'forbidden'],
		[404, 'not-found'],
		[409, 'conflict'],
		[429, 'rate-limited'],
		[500, 'server'],
		[400, 'http']
	] as const)('classifies HTTP %s without changing its metadata', (status, kind) => {
		expect(toCoverageReadError(new ApiError('server', status, 'code', 'trace'))).toEqual({
			kind,
			status,
			code: 'code',
			traceId: 'trace'
		});
	});
	it('distinguishes query limits from malformed data, bad input and transport failure', () => {
		expect(toCoverageReadError(new ApiError('narrow query', 400, 'NCC008')).kind).toBe(
			'range-limit'
		);
		expect(toCoverageReadError(new CoverageContractError('days')).kind).toBe('contract');
		expect(toCoverageReadError(new CoverageQueryError()).kind).toBe('query');
		expect(toCoverageReadError(new TypeError('offline')).kind).toBe('network');
	});
});
