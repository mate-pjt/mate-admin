import { afterEach, describe, expect, it, vi } from 'vitest';
import { postJson, setCsrfToken } from '$lib/api/http-client';
import { getAdminSession } from './admin-auth-api';

afterEach(() => setCsrfToken(null));

describe('administrator session', () => {
	it('uses the issued CSRF token for later commands', async () => {
		const sessionFetcher = vi.fn(
			async () =>
				new Response(
					JSON.stringify({
						isSuccess: true,
						data: {
							user: { id: 1, email: 'admin@mate.dev', name: '관리자' },
							roles: ['ADMIN'],
							permissions: ['AUDIT_READ'],
							csrfToken: 'csrf-123',
							expiresAt: '2026-07-29T12:00:00+09:00'
						}
					}),
					{ status: 200 }
				)
		) as unknown as typeof fetch;
		await getAdminSession(sessionFetcher);

		const commandFetcher = vi.fn(
			async () =>
				new Response(JSON.stringify({ isSuccess: true, data: { accepted: true } }), {
					status: 200
				})
		) as unknown as typeof fetch;
		await postJson(commandFetcher, '/v1/admin/example', { reason: 'reviewed' });

		expect(commandFetcher).toHaveBeenCalledWith(
			'/api/v1/admin/example',
			expect.objectContaining({
				headers: expect.objectContaining({ 'X-CSRF-Token': 'csrf-123' })
			})
		);
	});
});
