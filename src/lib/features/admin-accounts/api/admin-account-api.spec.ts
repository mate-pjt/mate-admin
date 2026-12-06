import { describe, expect, it, vi } from 'vitest';
import {
	createAdminAccount,
	issueTemporaryPassword,
	listAdminAccounts,
	updateAdminAccount
} from './admin-account-api';

const account = {
	id: 3,
	email: 'operator@mate.dev',
	role: 'OPERATOR',
	status: 'ACTIVE',
	createdBy: 'super@mate.dev',
	createdAt: '2026-12-04T10:00:00+09:00',
	updatedAt: '2026-12-04T10:00:00+09:00'
} as const;

function respond(body: unknown, status = 200) {
	return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

function sent(fetcher: ReturnType<typeof respond>) {
	const [url, options] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
	return {
		url,
		method: options.method,
		body: options.body === undefined ? undefined : JSON.parse(String(options.body))
	};
}

describe('admin account api', () => {
	it('lists accounts from the items envelope', async () => {
		const fetcher = respond({ isSuccess: true, data: { items: [account] } });
		await expect(listAdminAccounts(fetcher)).resolves.toEqual([account]);
		expect(sent(fetcher)).toEqual({
			url: '/api/v1/admin/admin-accounts',
			method: 'GET',
			body: undefined
		});
	});

	it('creates an account with email and role', async () => {
		const fetcher = respond({ isSuccess: true, data: account }, 201);
		await expect(
			createAdminAccount(fetcher, { email: 'operator@mate.dev', role: 'OPERATOR' })
		).resolves.toEqual(account);
		expect(sent(fetcher)).toEqual({
			url: '/api/v1/admin/admin-accounts',
			method: 'POST',
			body: { email: 'operator@mate.dev', role: 'OPERATOR' }
		});
	});

	it.each([
		[{ role: 'SUPER_ADMIN' as const }],
		[{ status: 'DISABLED' as const }],
		[{ status: 'ACTIVE' as const }]
	])('patches only the changed field %j', async (change) => {
		const fetcher = respond({ isSuccess: true, data: { ...account, ...change } });
		await updateAdminAccount(fetcher, 3, change);
		expect(sent(fetcher)).toEqual({
			url: '/api/v1/admin/admin-accounts/3',
			method: 'PATCH',
			body: change
		});
	});

	it('passes the Backend conflict message to the screen', async () => {
		const fetcher = respond(
			{
				isSuccess: false,
				code: 'ADMIN_ACCOUNT_LAST_SUPER_ADMIN',
				message: '마지막 최고 관리자는 바꿀 수 없습니다.'
			},
			409
		);
		await expect(updateAdminAccount(fetcher, 1, { status: 'DISABLED' })).rejects.toMatchObject({
			status: 409,
			code: 'ADMIN_ACCOUNT_LAST_SUPER_ADMIN',
			message: '마지막 최고 관리자는 바꿀 수 없습니다.'
		});
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it('issues a temporary password with an empty POST to the account path', async () => {
		const issued = { temporaryPassword: 'Xk7mPq2RtW9vHn4c', expiresAt: '2026-12-07T00:00:00Z' };
		const fetcher = respond({ isSuccess: true, data: issued });
		await expect(issueTemporaryPassword(fetcher, 3)).resolves.toEqual(issued);
		expect(sent(fetcher)).toEqual({
			url: '/api/v1/admin/admin-accounts/3/temporary-password',
			method: 'POST',
			body: undefined
		});
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});
