import { describe, expect, it, vi } from 'vitest';
import { load } from './+page';
import { load as loadDay } from './days/[date]/+page';

describe('coverage route input and errors', () => {
	it('canonicalizes an untouched first visit without an API call', async () => {
		const fetcher = vi.fn();
		await expect(
			load({
				fetch: fetcher,
				url: new URL('http://localhost/collection-coverage')
			} as unknown as Parameters<typeof load>[0])
		).rejects.toMatchObject({ status: 307 });
		expect(fetcher).not.toHaveBeenCalled();
	});
	it('shows invalid explicit selection without widening the request', async () => {
		const fetcher = vi.fn();
		await expect(
			load({
				fetch: fetcher,
				url: new URL('http://localhost/collection-coverage?businessType=GOODS')
			} as unknown as Parameters<typeof load>[0])
		).resolves.toMatchObject({ coverage: null, loadError: { kind: 'query' } });
		expect(fetcher).not.toHaveBeenCalled();
	});
	it('keeps the day API permission error visible', async () => {
		const fetcher = vi.fn(
			async () => new Response(JSON.stringify({ isSuccess: false }), { status: 403 })
		);
		await expect(
			loadDay({
				fetch: fetcher,
				params: { date: '2026-09-10' },
				url: new URL('http://localhost/collection-coverage/days/2026-09-10')
			} as unknown as Parameters<typeof loadDay>[0])
		).resolves.toMatchObject({ coverage: null, loadError: { kind: 'forbidden', status: 403 } });
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});
