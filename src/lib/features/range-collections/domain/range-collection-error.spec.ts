import { describe, expect, it } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import { RangeContractError, RangeInputError, toRangeError } from './range-collection-error';

describe('range public error contract', () => {
	it.each([
		['NRC001', 400, 'input'],
		['NRC002', 400, 'limit'],
		['NRC003', 409, 'disabled'],
		['NRC004', 409, 'preview-expired'],
		['NRC005', 409, 'stale-plan'],
		['NRC006', 409, 'key-conflict'],
		['NRC007', 409, 'no-executable-targets'],
		['NRC008', 429, 'rate-limited'],
		['NRC009', 404, 'not-found'],
		['NRC010', 409, 'invalid-history']
	] as const)('keeps %s independently actionable without error data', (code, status, kind) => {
		expect(toRangeError(new ApiError('not displayed', status, code, 'trace'), 'create')).toEqual({
			kind,
			status,
			code,
			traceId: 'trace',
			acceptance: 'rejected'
		});
	});
	it.each([
		[401, 'unauthenticated'],
		[403, 'forbidden'],
		[409, 'conflict'],
		[429, 'rate-limited'],
		[503, 'server']
	] as const)('keeps HTTP %s separate from coverage facts', (status, kind) => {
		expect(toRangeError(new ApiError('private', status), 'preview').kind).toBe(kind);
	});
	it('does not trust an error code with a mismatched authorization status', () => {
		expect(toRangeError(new ApiError('private', 401, 'NRC004'), 'create').kind).toBe(
			'unauthenticated'
		);
	});
	it('keeps by-key 404 uncertain including missing public error code', () => {
		for (const code of ['NRC009', undefined])
			expect(toRangeError(new ApiError('not committed', 404, code), 'recovery').acceptance).toBe(
				'unknown'
			);
	});
	it.each([
		new TypeError('offline'),
		new ApiError('bad envelope', 202),
		new RangeContractError('requestId'),
		new ApiError('unavailable', 503),
		new ApiError('request timed out', 408)
	])('does not claim a lost create response was rejected: %s', (error) => {
		expect(toRangeError(error, 'create').acceptance).toBe('unknown');
	});
	it('separates invalid unsent input and read contract error without copying private messages', () => {
		expect(toRangeError(new RangeInputError('reason'), 'create')).toEqual({
			kind: 'input',
			status: null,
			acceptance: 'not-sent'
		});
		expect(toRangeError(new RangeContractError('request'), 'read')).toEqual({
			kind: 'contract',
			status: null,
			acceptance: 'not-applicable'
		});
		expect(toRangeError(new ApiError('private body', 400), 'create')).not.toHaveProperty('message');
	});
});
