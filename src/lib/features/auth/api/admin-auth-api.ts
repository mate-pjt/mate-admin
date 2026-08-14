import { getJson, postJson, setCsrfToken } from '$lib/api/http-client';
import type { AdminSession } from '../domain/admin-session';

type Fetch = typeof fetch;

const PATH = '/v1/admin/auth';

interface AdminSessionDto extends Omit<AdminSession, 'user'> {
	user: Omit<AdminSession['user'], 'id'> & { id: string | number };
}

const mapSession = (dto: AdminSessionDto): AdminSession => ({
	...dto,
	user: { ...dto.user, id: String(dto.user.id) }
});

export async function getAdminSession(fetcher: Fetch): Promise<AdminSession> {
	const session = mapSession(await getJson<AdminSessionDto>(fetcher, `${PATH}/session`));
	setCsrfToken(session.csrfToken);
	return session;
}

export async function loginAdmin(
	fetcher: Fetch,
	email: string,
	password: string
): Promise<AdminSession> {
	const session = mapSession(
		await postJson<AdminSessionDto>(fetcher, `${PATH}/login`, { email, password })
	);
	setCsrfToken(session.csrfToken);
	return session;
}

export async function logoutAdmin(fetcher: Fetch): Promise<{ loggedOut: boolean }> {
	try {
		return await postJson(fetcher, `${PATH}/logout`);
	} finally {
		setCsrfToken(null);
	}
}
