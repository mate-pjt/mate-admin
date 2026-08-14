import { redirect } from '@sveltejs/kit';
import { adminAuthMode } from '$lib/app/config/public-config';
import { ApiError } from '$lib/api/api-error';
import { getAdminSession } from '$lib/features/auth/api/admin-auth-api';
import { localDevelopmentSession } from '$lib/features/auth/domain/admin-session';
import type { LayoutLoad } from './$types';

export const ssr = false;

export const load: LayoutLoad = async ({ fetch, url }) => {
	if (adminAuthMode === 'disabled') {
		return { adminSession: localDevelopmentSession, authRequired: false };
	}

	if (url.pathname === '/login') {
		return { adminSession: null, authRequired: true };
	}

	try {
		return { adminSession: await getAdminSession(fetch), authRequired: true };
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) {
			const target = `${url.pathname}${url.search}`;
			redirect(307, `/login?redirect=${encodeURIComponent(target)}`);
		}
		throw error;
	}
};
