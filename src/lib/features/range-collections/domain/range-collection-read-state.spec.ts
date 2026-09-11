import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import { createRangeReader, readRangeOnce } from './range-collection-read-state';
function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}
afterEach(() => {
	vi.useRealTimers();
});
describe('independent bounded range reads', () => {
	it('does not read until requested and does not overlap refresh for the same context', async () => {
		const changed = vi.fn();
		const reader = createRangeReader<string>(changed);
		const wait = deferred<string>();
		const read = vi.fn(() => wait.promise);
		expect(reader.state.phase).toBe('idle');
		expect(changed).not.toHaveBeenCalled();
		const running = reader.load('0/20', read);
		await reader.load('0/20', read);
		expect(read).toHaveBeenCalledTimes(1);
		wait.resolve('page0');
		await running;
		expect(reader.state.data).toBe('page0');
	});
	it.each(['resolve', 'reject'] as const)(
		'context change ends old await and ignores late %s',
		async (outcome) => {
			const reader = createRangeReader<string>(vi.fn());
			const old = deferred<string>();
			const running = reader.load('a', () => old.promise);
			await reader.load('b', async () => 'new');
			await running;
			if (outcome === 'resolve') old.resolve('old');
			else old.reject(new Error('old'));
			await Promise.resolve();
			expect(reader.state.data).toBe('new');
			expect(reader.state.phase).toBe('ready');
		}
	);
	it('a never-settling read times out, ends await, and permits only an explicit refresh', async () => {
		vi.useFakeTimers();
		const reader = createRangeReader<string>(vi.fn());
		const read = vi.fn(() => new Promise<string>(() => {}));
		const running = reader.load('a', read);
		await vi.advanceTimersByTimeAsync(30_000);
		await running;
		expect(reader.state).toMatchObject({ phase: 'error', waitTimedOut: true, data: null });
		expect(read).toHaveBeenCalledTimes(1);
		expect(vi.getTimerCount()).toBe(0);
		await reader.load('a', async () => 'manual');
		expect(reader.state.data).toBe('manual');
	});
	it('dispose clears timers and ends awaiting without publishing late success or rejection', async () => {
		vi.useFakeTimers();
		const changed = vi.fn();
		const reader = createRangeReader<string>(changed);
		const wait = deferred<string>();
		const running = reader.load('a', () => wait.promise);
		const count = changed.mock.calls.length;
		reader.dispose();
		await running;
		wait.reject(new Error('late'));
		await vi.runAllTimersAsync();
		expect(changed).toHaveBeenCalledTimes(count);
		expect(vi.getTimerCount()).toBe(0);
	});
	it.each([401, 403, 404, 409, 429, 503])(
		'preserves a read-only %s error and never changes submission acceptance',
		async (status) => {
			const result = await readRangeOnce(() =>
				Promise.reject(new ApiError('private detail', status))
			);
			expect(result.phase).toBe('error');
			expect(result.error?.status).toBe(status);
			expect(result.error?.acceptance).toBe('not-applicable');
			expect(result.data).toBeNull();
		}
	);
	it('one-shot PageLoad reads share the same timeout and release their resources', async () => {
		vi.useFakeTimers();
		const running = readRangeOnce(() => new Promise<never>(() => {}));
		await vi.advanceTimersByTimeAsync(30_000);
		expect((await running).waitTimedOut).toBe(true);
		expect(vi.getTimerCount()).toBe(0);
	});
});
