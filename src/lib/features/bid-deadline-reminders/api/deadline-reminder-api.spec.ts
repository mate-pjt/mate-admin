import { describe, expect, it, vi } from 'vitest';
import {
	createDeadlineReminderRule,
	deleteDeadlineReminderRule,
	getDeadlineReminderRules,
	updateDeadlineReminderRule
} from './deadline-reminder-api';
import { parseReminderRule, parseReminderRules } from './deadline-reminder-contract';

const rule = {
	id: 1,
	value: 1,
	unit: 'DAY' as const,
	offsetMinutes: 1440,
	effectiveFrom: '2026-09-06T08:30:00+09:00',
	revision: 1,
	createdAt: '2026-09-06T08:30:00+09:00',
	updatedAt: '2026-09-06T08:30:00+09:00'
};

function response(data: unknown, status = 200) {
	return vi.fn(async () => new Response(JSON.stringify({ isSuccess: true, data }), { status }));
}

describe('actual rule response', () => {
	it.each([0, -1, 1.5, '1', Number.MAX_SAFE_INTEGER + 1])(
		'rejects invalid id and revision %s independently',
		(number) => {
			for (const field of ['id', 'revision'])
				expect(() => parseReminderRule({ ...rule, [field]: number })).toThrow();
		}
	);
	it('preserves largest safe identifiers and rejects a partially corrupt list', () => {
		expect(
			parseReminderRule({ ...rule, id: Number.MAX_SAFE_INTEGER, revision: Number.MAX_SAFE_INTEGER })
		).toMatchObject({ id: Number.MAX_SAFE_INTEGER, revision: Number.MAX_SAFE_INTEGER });
		expect(() => parseReminderRules([rule, { ...rule, id: 2, value: 0 }])).toThrow();
	});
	it('accepts actual fields and empty list without seed', () => {
		expect(parseReminderRule(rule)).toEqual(rule);
		expect(parseReminderRules([])).toEqual([]);
	});
	it.each([
		{ id: Number.MAX_SAFE_INTEGER + 1 },
		{ revision: Number.MAX_SAFE_INTEGER + 1 },
		{ id: '1' },
		{ revision: 0 },
		{ value: '1' },
		{ unit: 'WEEK' },
		{ value: 0 },
		{ offsetMinutes: 1 },
		{ effectiveFrom: null },
		{ createdAt: '2026-02-30T08:30:00Z' },
		{ updatedAt: '2026-09-06T25:00:00Z' },
		{ effectiveFrom: '2026-09-06T08:30:00' },
		{ effectiveFrom: '2026-09-06T08:30:00+19:00' },
		{ effectiveFrom: '2026-09-06T08:30:00+09:60' }
	])('rejects unsafe or inconsistent response %j', (override) => {
		expect(() => parseReminderRule({ ...rule, ...override })).toThrow();
	});
	it.each(['2024-02-29T23:59:59.123456789Z', '2026-09-06T08:30+09:00'])(
		'preserves valid timestamps %s',
		(effectiveFrom) => {
			expect(parseReminderRule({ ...rule, effectiveFrom }).effectiveFrom).toBe(effectiveFrom);
		}
	);
	it('rejects duplicate ids, intervals and non-array lists', () => {
		expect(() => parseReminderRules([rule, { ...rule, value: 2, offsetMinutes: 2880 }])).toThrow();
		expect(() => parseReminderRules([rule, { ...rule, id: 2 }])).toThrow();
		expect(() => parseReminderRules({ items: [] })).toThrow();
	});
});

describe('rule API', () => {
	it('accepts a same-value same-unit no-op without requiring revision increment', async () => {
		await expect(
			updateDeadlineReminderRule(response(rule), rule.id, rule.revision, rule, [rule])
		).resolves.toEqual(rule);
	});
	it('gets rules through the shared base', async () => {
		const fetcher = response([]);
		await expect(getDeadlineReminderRules(fetcher)).resolves.toEqual([]);
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/bid-notice-deadline-reminder-rules',
			expect.objectContaining({ method: 'GET' })
		);
	});
	it('creates and updates with actual JSON and checked revision', async () => {
		const create = response(rule, 201);
		await expect(
			createDeadlineReminderRule(create, { value: 1, unit: 'DAY' }, [])
		).resolves.toEqual(rule);
		expect(create).toHaveBeenCalledWith(
			'/api/v1/admin/bid-notice-deadline-reminder-rules',
			expect.objectContaining({ method: 'POST', body: JSON.stringify({ value: 1, unit: 'DAY' }) })
		);
		const saved = { ...rule, value: 24, unit: 'HOUR' as const, revision: 2 };
		const update = response(saved);
		await expect(
			updateDeadlineReminderRule(update, 1, 1, { value: 24, unit: 'HOUR' }, [rule])
		).resolves.toEqual(saved);
		expect(update).toHaveBeenCalledWith(
			'/api/v1/admin/bid-notice-deadline-reminder-rules/1',
			expect.objectContaining({
				method: 'PUT',
				body: JSON.stringify({ value: 24, unit: 'HOUR', expectedRevision: 1 })
			})
		);
	});
	it('deletes with query revision and no JSON body', async () => {
		const fetcher = response(undefined);
		await expect(deleteDeadlineReminderRule(fetcher, 1, 7)).resolves.toBeUndefined();
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/bid-notice-deadline-reminder-rules/1?expectedRevision=7',
			expect.objectContaining({ method: 'DELETE', body: undefined })
		);
	});
	it('blocks unsafe targets and duplicate input before fetching', async () => {
		const fetcher = response(rule);
		await expect(
			deleteDeadlineReminderRule(fetcher, Number.MAX_SAFE_INTEGER + 1, 1)
		).rejects.toThrow();
		await expect(
			updateDeadlineReminderRule(fetcher, 1, Number.MAX_SAFE_INTEGER + 1, rule, [])
		).rejects.toThrow();
		await expect(
			createDeadlineReminderRule(fetcher, { value: 24, unit: 'HOUR' }, [rule])
		).rejects.toMatchObject({ code: 'LOCAL_DUPLICATE_INTERVAL' });
		expect(fetcher).not.toHaveBeenCalled();
	});
	it('rejects saved responses that do not match the requested rule', async () => {
		await expect(
			createDeadlineReminderRule(response(rule, 201), { value: 5, unit: 'HOUR' }, [])
		).rejects.toMatchObject({ code: 'INVALID_REMINDER_RESPONSE' });
		await expect(
			updateDeadlineReminderRule(response({ ...rule, id: 2 }), 1, 1, rule, [])
		).rejects.toMatchObject({ code: 'INVALID_REMINDER_RESPONSE' });
	});
	it.each([
		[400, 'BDR001'],
		[404, 'BDR002'],
		[409, 'BDR003'],
		[409, 'BDR004']
	])('preserves %s %s without retrying', async (status, code) => {
		const fetcher = vi.fn(
			async () =>
				new Response(JSON.stringify({ isSuccess: false, code }), { status: status as number })
		);
		await expect(updateDeadlineReminderRule(fetcher, 1, 1, rule, [])).rejects.toMatchObject({
			status,
			code
		});
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it('does not retry a create whose result was lost', async () => {
		const fetcher = vi.fn().mockRejectedValue(new TypeError('network'));
		await expect(createDeadlineReminderRule(fetcher, rule, [])).rejects.toThrow('network');
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});
