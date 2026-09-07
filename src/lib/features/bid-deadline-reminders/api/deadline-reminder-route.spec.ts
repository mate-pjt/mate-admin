import { describe, expect, it, vi } from 'vitest';
import { load } from '../../../../routes/operation-policies/deadline-reminders/+page';

describe('reminder route authorization boundary', () => {
	it.each([null, { permissions: [] }])(
		'does not fetch without read permission: %j',
		async (adminSession) => {
			const fetch = vi.fn();
			const result = await load({ parent: async () => ({ adminSession }), fetch } as never);
			expect(result).toEqual({ allowed: false, rules: null, failure: null });
			expect(fetch).not.toHaveBeenCalled();
		}
	);
	it.each([401, 403, 500])('keeps backend denial/failure visible: %s', async (status) => {
		const fetch = vi.fn(async () => new Response(JSON.stringify({ isSuccess: false }), { status }));
		const result = await load({
			parent: async () => ({ adminSession: { permissions: ['OPERATION_POLICY_READ'] } }),
			fetch
		} as never);
		expect(result).toMatchObject({
			allowed: true,
			rules: null,
			failure: {
				kind: status === 401 ? 'unauthenticated' : status === 403 ? 'forbidden' : 'unavailable'
			}
		});
		expect(fetch).toHaveBeenCalledTimes(1);
	});
});
