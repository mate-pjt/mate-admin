import { dev } from '$app/environment';
import { env } from '$env/dynamic/public';
import { normalizeApiBasePath } from './api-base-path';

export const apiBasePath = normalizeApiBasePath(env.PUBLIC_API_BASE_PATH);

export type AdminAuthMode = 'disabled' | 'required';

export const adminAuthMode: AdminAuthMode =
	env.PUBLIC_ADMIN_AUTH_MODE?.trim().toLowerCase() === 'required' ? 'required' : 'disabled';

export const bidNoticeMockEnabled =
	dev || env.PUBLIC_BID_NOTICE_MOCK_ENABLED?.trim().toLowerCase() === 'true';
