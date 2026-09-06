import { describe, expect, it } from 'vitest';
import { validateReminderInterval, type DeadlineReminderRule } from './deadline-reminder-rule';
import { describeReminderFailure } from './deadline-reminder-error';
import { ApiError } from '$lib/api/api-error';

describe('reminder interval', () => {
	it('rejects a different rule with the same interval even while editing', () => {
		const rules = [
			{ id: 1, offsetMinutes: 1440 },
			{ id: 2, offsetMinutes: 60 }
		] as DeadlineReminderRule[];
		expect(validateReminderInterval('60', 'MINUTE', rules, 1)).toMatchObject({
			valid: false,
			reason: 'duplicate'
		});
		expect(validateReminderInterval('1440', 'MINUTE', rules, 1)).toMatchObject({
			valid: true,
			offsetMinutes: 1440
		});
	});
	it.each([
		[6, 'DAY', 8640],
		[5, 'HOUR', 300],
		['10', 'MINUTE', 10],
		[2147483647, 'MINUTE', 2147483647],
		[1491308, 'DAY', 2147483520],
		[35791394, 'HOUR', 2147483640]
	])('converts %s %s to exact minutes', (value, unit, offsetMinutes) => {
		expect(validateReminderInterval(value, unit)).toMatchObject({ valid: true, offsetMinutes });
	});
	it.each([
		0,
		-1,
		1.5,
		'',
		' ',
		'1.0',
		'1e3',
		'+1',
		'0x10',
		'1,000',
		NaN,
		Infinity,
		2147483648,
		Number.MAX_SAFE_INTEGER + 1,
		null
	])('rejects invalid value %s', (value) => {
		expect(validateReminderInterval(value, 'MINUTE')).toMatchObject({
			valid: false,
			reason: 'invalid-interval'
		});
	});
	it.each([
		[1491309, 'DAY'],
		[35791395, 'HOUR'],
		[1, 'WEEK']
	])('rejects overflow or unknown unit', (value, unit) => {
		expect(validateReminderInterval(value, unit).valid).toBe(false);
	});
	it('rejects equivalent intervals except the edited rule', () => {
		const rules = [{ id: 1, offsetMinutes: 1440 }] as DeadlineReminderRule[];
		expect(validateReminderInterval(24, 'HOUR', rules)).toMatchObject({
			valid: false,
			reason: 'duplicate'
		});
		expect(validateReminderInterval(24, 'HOUR', rules, 1)).toMatchObject({
			valid: true,
			offsetMinutes: 1440
		});
		expect(validateReminderInterval(1, 'DAY', rules, 2).valid).toBe(false);
	});
});

describe('failure meaning', () => {
	it.each([
		[400, 'BDR001', 'invalid-interval'],
		[404, 'BDR002', 'not-found'],
		[409, 'BDR003', 'duplicate'],
		[409, 'BDR004', 'conflict'],
		[401, 'AUTH', 'unauthenticated'],
		[403, 'AUTH', 'forbidden']
	])('maps %s %s', (status, code, kind) => {
		expect(
			describeReminderFailure(
				new ApiError('private server detail', status as number, code as string),
				'mutation'
			).kind
		).toBe(kind);
	});
	it.each([
		new TypeError('network'),
		new ApiError('bad json', 200),
		new ApiError('server error', 500)
	])('keeps uncertain mutations separate from failed reads', (error) => {
		expect(describeReminderFailure(error, 'mutation').kind).toBe('unknown-outcome');
		expect(describeReminderFailure(error, 'read').kind).not.toBe('unknown-outcome');
		expect(describeReminderFailure(error, 'mutation').message).not.toContain(error.message);
	});
});
