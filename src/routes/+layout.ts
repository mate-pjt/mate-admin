import { redirect } from '@sveltejs/kit';
import { adminAuthMode } from '$lib/app/config/public-config';
import { ApiError } from '$lib/api/api-error';
import { getAdminMe } from '$lib/features/auth/api/admin-auth-api';
import { localDevelopmentSession } from '$lib/features/auth/domain/admin-session';
import type { LayoutLoad } from './$types';

export const ssr = false;

/**
 * 인증 필수 모드에서는 모든 화면 전에 로그인한 관리자를 조회한다.
 * 세션이 없으면(401) 지금 주소를 returnTo에 담아 로그인 화면으로 보낸다.
 * 로컬 개발 모드는 로그인 없이 최고 관리자 권한의 로컬 세션을 쓴다.
 */
export const load: LayoutLoad = async ({ fetch, url }) => {
	if (adminAuthMode === 'disabled') {
		return { adminSession: localDevelopmentSession, authRequired: false };
	}

	if (url.pathname === '/login') {
		return { adminSession: null, authRequired: true };
	}

	try {
		return { adminSession: await getAdminMe(fetch), authRequired: true };
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) {
			const returnTo = `${url.pathname}${url.search}`;
			redirect(307, `/login?${new URLSearchParams({ returnTo })}`);
		}
		throw error;
	}
};
