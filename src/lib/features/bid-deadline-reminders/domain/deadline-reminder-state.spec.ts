import { describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { createReminderState } from './deadline-reminder-state';
import { describeReminderFailure } from './deadline-reminder-error';
import { ApiError } from '$lib/api/api-error';

const rule = {
	id: 1,
	value: 1,
	unit: 'DAY' as const,
	offsetMinutes: 1440,
	effectiveFrom: '2026-09-06T08:30:00Z',
	revision: 1,
	createdAt: '2026-09-06T08:30:00Z',
	updatedAt: '2026-09-06T08:30:00Z'
};
function envelope(data?: unknown) {
	return new Response(JSON.stringify({ isSuccess: true, data }));
}
function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => {
		resolve = done;
	});
	return { promise, resolve };
}

describe('independent mutation and concurrency contracts', () => {
	it.each(['create', 'update', 'delete'] as const)(
		'%s confirms once and retains saved fact across repeated read failures',
		async (kind) => {
			const fetcher = vi
				.fn()
				.mockResolvedValueOnce(envelope(kind === 'delete' ? undefined : rule))
				.mockRejectedValueOnce(new TypeError('lost read'))
				.mockRejectedValueOnce(new TypeError('lost read again'))
				.mockResolvedValueOnce(envelope(kind === 'delete' ? [] : [rule]));
			const state = createReminderState(fetcher, kind === 'create' ? [] : [rule]);
			expect(state.prepare(kind, '1', 'DAY', kind === 'create' ? undefined : rule)).toBe(true);
			await state.refresh();
			expect(fetcher).not.toHaveBeenCalled();
			await state.confirm();
			await state.refresh();
			expect(get(state)).toMatchObject({ saved: true, requiresRefresh: true, pending: null });
			expect(get(state).message).toContain('변경은 저장되었지만');
			await state.confirm();
			await state.refresh();
			expect(fetcher.mock.calls.map((call) => call[1].method)).toEqual([
				kind === 'create' ? 'POST' : kind === 'update' ? 'PUT' : 'DELETE',
				'GET',
				'GET',
				'GET'
			]);
		}
	);
	it.each([
		[400, 'BDR001', 'invalid-interval', false],
		[400, 'C001', 'rejected', true],
		[404, 'BDR002', 'not-found', true],
		[409, 'BDR003', 'duplicate', true],
		[409, 'BDR004', 'conflict', true],
		[401, 'AUTH', 'unauthenticated', true],
		[403, 'AUTH', 'forbidden', true],
		[408, 'TIMEOUT', 'unknown-outcome', true],
		[500, 'ERROR', 'unknown-outcome', true]
	] as const)('classifies %s/%s without retry', async (status, code, failure, requiresRefresh) => {
		const fetcher = vi.fn(
			async () =>
				new Response(JSON.stringify({ isSuccess: false, code, message: 'private detail' }), {
					status
				})
		);
		const state = createReminderState(fetcher, [rule]);
		state.prepare('update', '24', 'HOUR', rule);
		await state.confirm();
		await state.confirm();
		expect(get(state)).toMatchObject({ failure, requiresRefresh, saved: false, pending: null });
		expect(get(state).message).not.toContain('private detail');
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it.each(['create', 'update', 'delete'] as const)(
		'%s unreadable successful response remains unknown',
		async (kind) => {
			const fetcher = vi.fn(
				async () => new Response('not json', { status: kind === 'create' ? 201 : 200 })
			);
			const state = createReminderState(fetcher, kind === 'create' ? [] : [rule]);
			state.prepare(kind, '1', 'DAY', rule);
			await state.confirm();
			expect(get(state)).toMatchObject({
				saved: false,
				requiresRefresh: true,
				failure: 'unknown-outcome'
			});
			expect(fetcher).toHaveBeenCalledTimes(1);
		}
	);
	it('rejects stale editor revisions after a fresh read and never upgrades the command', async () => {
		const fetcher = vi.fn(async () => envelope([{ ...rule, revision: 2 }]));
		const state = createReminderState(fetcher, [rule]);
		await state.refresh();
		expect(state.prepare('update', '24', 'HOUR', rule)).toBe(false);
		await state.confirm();
		expect(fetcher).toHaveBeenCalledTimes(1);
		expect(get(state).requiresRefresh).toBe(true);
	});
	it('ignores stale read rejection after newer success', async () => {
		const old = deferred<Response>();
		const fetcher = vi
			.fn()
			.mockReturnValueOnce(old.promise)
			.mockResolvedValueOnce(envelope([rule]));
		const state = createReminderState(fetcher, []);
		const pending = state.refresh();
		await state.refresh();
		old.resolve(new Response('bad', { status: 500 }));
		await pending;
		expect(get(state)).toMatchObject({ rules: [rule], requiresRefresh: false, failure: null });
	});
	it('cancel sends nothing and disposed mutation failure publishes nothing', async () => {
		const request = deferred<Response>();
		const fetcher = vi.fn().mockReturnValue(request.promise);
		const state = createReminderState(fetcher, [rule]);
		state.prepare('delete', '', 'DAY', rule);
		state.cancel();
		await state.confirm();
		expect(fetcher).not.toHaveBeenCalled();
		state.prepare('delete', '', 'DAY', rule);
		const pending = state.confirm();
		await state.refresh();
		state.dispose();
		const before = get(state);
		request.resolve(new Response('failure', { status: 500 }));
		await pending;
		expect(get(state)).toBe(before);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});

describe('reminder interaction state', () => {
	it('treats 408 mutation as unknown and read as unavailable', () => {
		expect(describeReminderFailure(new ApiError('timeout', 408), 'mutation').kind).toBe(
			'unknown-outcome'
		);
		expect(describeReminderFailure(new ApiError('timeout', 408), 'read').kind).toBe('unavailable');
	});
	it('preserves raw invalid input before confirmation', () => {
		const fetcher = vi.fn();
		const state = createReminderState(fetcher, []);
		for (const raw of ['1e3', '1.5']) expect(state.prepare('create', raw, 'MINUTE')).toBe(false);
		expect(fetcher).not.toHaveBeenCalled();
		expect(get(state).pending).toBeNull();
	});
	it('freezes target and prevents resubmission and cancel while pending', async () => {
		const request = deferred<Response>();
		const fetcher = vi
			.fn()
			.mockReturnValueOnce(request.promise)
			.mockResolvedValueOnce(envelope([]));
		const state = createReminderState(fetcher, [rule]);
		const target = { ...rule };
		state.prepare('delete', '', 'DAY', target);
		target.revision = 9;
		const pending = state.confirm();
		await state.confirm();
		state.cancel();
		expect(get(state).phase).toBe('mutating');
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			expect.stringContaining('expectedRevision=1'),
			expect.objectContaining({ method: 'DELETE' })
		);
		request.resolve(envelope());
		await pending;
		expect(get(state).rules).toEqual([]);
	});
	it('keeps successful save distinct from failed refresh and retries GET only', async () => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(envelope(rule))
			.mockRejectedValueOnce(new TypeError('network'))
			.mockResolvedValueOnce(envelope([rule]));
		const state = createReminderState(fetcher, []);
		state.prepare('create', '1', 'DAY');
		await state.confirm();
		expect(get(state)).toMatchObject({ saved: true, requiresRefresh: true });
		expect(get(state).message).toContain('변경은 저장되었지만');
		expect(state.prepare('create', '2', 'DAY')).toBe(false);
		await state.refresh();
		expect(fetcher.mock.calls.map((call) => call[1].method)).toEqual(['POST', 'GET', 'GET']);
		expect(get(state)).toMatchObject({ rules: [rule], requiresRefresh: false });
	});
	it.each([
		[409, 'BDR004'],
		[408, undefined]
	])('requires fresh lookup and new confirmation after %s', async (status, code) => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce(new Response(JSON.stringify({ isSuccess: false, code }), { status }))
			.mockResolvedValueOnce(envelope([{ ...rule, revision: 2 }]));
		const state = createReminderState(fetcher, [rule]);
		state.prepare('delete', '', 'DAY', rule);
		await state.confirm();
		expect(get(state)).toMatchObject({ pending: null, requiresRefresh: true });
		await state.confirm();
		expect(fetcher).toHaveBeenCalledTimes(1);
		await state.refresh();
		await state.confirm();
		expect(fetcher).toHaveBeenCalledTimes(2);
		expect(get(state).pending).toBeNull();
	});
	it('ignores older reads and responses after disposal', async () => {
		const first = deferred<Response>();
		const second = deferred<Response>();
		const fetcher = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
		const state = createReminderState(fetcher, []);
		const one = state.refresh();
		const two = state.refresh();
		second.resolve(envelope([rule]));
		await two;
		first.resolve(envelope([]));
		await one;
		expect(get(state).rules).toEqual([rule]);
		const third = deferred<Response>();
		fetcher.mockReturnValueOnce(third.promise);
		const three = state.refresh();
		state.dispose();
		const before = get(state);
		third.resolve(envelope([]));
		await three;
		expect(get(state)).toBe(before);
	});
	it('does not fetch or publish after a mutation completes on a departed page', async () => {
		const request = deferred<Response>();
		const fetcher = vi.fn().mockReturnValue(request.promise);
		const state = createReminderState(fetcher, [rule]);
		state.prepare('delete', '', 'DAY', rule);
		const pending = state.confirm();
		state.dispose();
		const before = get(state);
		request.resolve(envelope());
		await pending;
		expect(get(state)).toBe(before);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});
