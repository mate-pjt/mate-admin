import { getJson, postJson, putJson } from '$lib/api/http-client';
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
 * 관리자 아이디(이메일)·비밀번호로 로그인한다. 성공하면 Backend가 세션 쿠키를 심는다.
 * 임시 비밀번호면 403 `ADMIN_PASSWORD_CHANGE_REQUIRED`, 틀리면 401 `ADMIN_LOGIN_FAILED`가 ApiError로 전달된다.
 */
export function loginAdmin(
	fetcher: Fetch,
	credentials: { loginId: string; password: string }
): Promise<AdminMeDto> {
	return postJson(fetcher, '/v1/admin/auth/login', credentials);
}

/**
 * 최고 관리자에게 받은 임시 비밀번호를 확인하고 새 비밀번호로 바꾼 뒤 바로 로그인한다.
 * 새 비밀번호가 규칙에 맞지 않으면 400 `ADMIN_PASSWORD_POLICY_VIOLATION`이 어긴 규칙 문구와 함께 전달된다.
 */
export function completeInitialPassword(
	fetcher: Fetch,
	body: { loginId: string; temporaryPassword: string; newPassword: string }
): Promise<AdminMeDto> {
	return postJson(fetcher, '/v1/admin/auth/initial-password', body);
}

/**
 * 로그인한 관리자가 지금 비밀번호를 확인받고 새 비밀번호로 바꾼다.
 * 성공하면 Backend가 다른 기기의 로그인을 모두 끝내고 이 브라우저에 새 세션 쿠키를 심는다.
 * 지금 비밀번호가 틀리면 400 `ADMIN_CURRENT_PASSWORD_MISMATCH`, 규칙 위반은 400 `ADMIN_PASSWORD_POLICY_VIOLATION`,
 * 실패가 쌓여 잠겼으면 429 `ADMIN_LOGIN_RATE_LIMITED`가 ApiError로 전달된다.
 */
export function changeAdminPassword(
	fetcher: Fetch,
	body: { currentPassword: string; newPassword: string }
): Promise<{ changed: boolean }> {
	return putJson(fetcher, '/v1/admin/me/password', body);
}
