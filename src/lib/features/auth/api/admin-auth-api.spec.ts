import { describe, expect, it, vi } from 'vitest';
import {
	changeAdminPassword,
	completeInitialPassword,
	getAdminMe,
	loginAdmin,
	logoutAdmin
} from './admin-auth-api';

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

	it('posts the login id and password once to the login endpoint', async () => {
		const fetcher = respond({ id: 1, email: 'super@example.invalid', role: 'SUPER_ADMIN' });
		await loginAdmin(fetcher, {
			loginId: 'super@example.invalid',
			password: 'correct-horse-battery'
		});
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/auth/login',
			expect.objectContaining({
				method: 'POST',
				credentials: 'same-origin',
				body: JSON.stringify({
					loginId: 'super@example.invalid',
					password: 'correct-horse-battery'
				})
			})
		);
	});

	it('posts the temporary and new password once to the initial-password endpoint', async () => {
		const fetcher = respond({ id: 1, email: 'super@example.invalid', role: 'SUPER_ADMIN' });
		const body = {
			loginId: 'super@example.invalid',
			temporaryPassword: 'Xk7mPq2RtW9vHn4c',
			newPassword: 'correct-horse-battery'
		};
		await completeInitialPassword(fetcher, body);
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/auth/initial-password',
			expect.objectContaining({ method: 'POST', body: JSON.stringify(body) })
		);
	});

	it('passes the change-required code and retry seconds to the caller', async () => {
		const required = vi.fn(
			async () =>
				new Response(
					JSON.stringify({
						isSuccess: false,
						code: 'ADMIN_PASSWORD_CHANGE_REQUIRED',
						message: 'x'
					}),
					{ status: 403 }
				)
		);
		await expect(loginAdmin(required, { loginId: 'a', password: 'b' })).rejects.toMatchObject({
			status: 403,
			code: 'ADMIN_PASSWORD_CHANGE_REQUIRED'
		});
		const limited = vi.fn(
			async () =>
				new Response(
					JSON.stringify({
						isSuccess: false,
						code: 'ADMIN_LOGIN_RATE_LIMITED',
						message: 'x',
						retryAfterSeconds: 540
					}),
					{ status: 429 }
				)
		);
		await expect(loginAdmin(limited, { loginId: 'a', password: 'b' })).rejects.toMatchObject({
			status: 429,
			retryAfterSeconds: 540
		});
	});

	it('puts the current and new password once to the own password endpoint', async () => {
		const fetcher = respond({ changed: true });
		const body = { currentPassword: 'correct-horse-battery', newPassword: 'another-horse-staple' };
		await expect(changeAdminPassword(fetcher, body)).resolves.toEqual({ changed: true });
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/me/password',
			expect.objectContaining({
				method: 'PUT',
				credentials: 'same-origin',
				body: JSON.stringify(body)
			})
		);
	});
});
