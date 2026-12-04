import { getJson, postJson } from '$lib/api/http-client';
import { apiBasePath } from '$lib/app/config/public-config';
import { permissionsForRole, type AdminRole, type AdminSession } from '../domain/admin-session';

type Fetch = typeof fetch;

interface AdminMeDto {
	id: number;
	email: string;
	role: AdminRole;
}

/**
 * 세션 쿠키로 로그인한 관리자를 조회하고 역할에서 화면 권한을 만든다.
 * 세션이 없으면 Backend가 401을 돌려주며 ApiError로 전달된다.
 */
export async function getAdminMe(fetcher: Fetch): Promise<AdminSession> {
	const me = await getJson<AdminMeDto>(fetcher, '/v1/admin/me');
	return {
		id: String(me.id),
		email: me.email,
		role: me.role,
		permissions: permissionsForRole(me.role)
	};
}

/** Backend가 세션 쿠키를 지운다. 계약상 항상 성공한다. */
export function logoutAdmin(fetcher: Fetch): Promise<{ loggedOut: boolean }> {
	return postJson(fetcher, '/v1/admin/auth/logout');
}

/**
 * 브라우저가 직접 이동할 Google 로그인 시작 주소다. Backend가 Google로 보낸 뒤
 * 로그인에 성공하면 returnTo로, 실패하면 `/login?error=<CODE>`로 돌려보낸다.
 * @param returnTo safeReturnTo로 거른 같은 출처 절대 경로
 */
export function googleAuthorizationUrl(returnTo: string): string {
	return `${apiBasePath}/v1/admin/auth/google/authorizations?${new URLSearchParams({ returnTo })}`;
}
