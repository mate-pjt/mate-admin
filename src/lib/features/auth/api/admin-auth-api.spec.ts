import { describe, expect, it, vi } from 'vitest';
import { getAdminMe, googleAuthorizationUrl, logoutAdmin } from './admin-auth-api';

function respond(data: unknown, status = 200) {
	return vi.fn(
		async () => new Response(JSON.stringify({ isSuccess: status < 400, data }), { status })
	);
}

describe('administrator session', () => {
	it('loads the logged-in admin and derives permissions from the role', async () => {
		const fetcher = respond({ id: 7, email: 'operator@mate.dev', role: 'OPERATOR' });
		const session = await getAdminMe(fetcher);

		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/me',
			expect.objectContaining({ method: 'GET', credentials: 'same-origin' })
		);
		expect(session).toMatchObject({ id: '7', email: 'operator@mate.dev', role: 'OPERATOR' });
		expect(session.permissions).toContain('AUDIT_READ');
		expect(session.permissions).not.toContain('ADMIN_ACCESS_MANAGE');
	});

	it('passes 401 to the caller so the layout can send the browser to login', async () => {
		await expect(getAdminMe(respond(null, 401))).rejects.toMatchObject({ status: 401 });
	});

	it('posts logout once without a body', async () => {
		const fetcher = respond({ loggedOut: true });
		await expect(logoutAdmin(fetcher)).resolves.toEqual({ loggedOut: true });
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/auth/logout',
			expect.objectContaining({ method: 'POST', body: undefined })
		);
	});

	it('builds the Google authorization address with an encoded return path', () => {
		expect(googleAuthorizationUrl('/collection-runs?page=2')).toBe(
			'/api/v1/admin/auth/google/authorizations?returnTo=%2Fcollection-runs%3Fpage%3D2'
		);
	});
});
