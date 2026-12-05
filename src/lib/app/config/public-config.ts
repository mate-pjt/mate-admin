import { dev } from '$app/environment';
import { env } from '$env/dynamic/public';
import { normalizeApiBasePath } from './api-base-path';

export const apiBasePath = normalizeApiBasePath(env.PUBLIC_API_BASE_PATH);

export type AdminAuthMode = 'disabled' | 'required';

export const adminAuthMode: AdminAuthMode =
	env.PUBLIC_ADMIN_AUTH_MODE?.trim().toLowerCase() === 'required' ? 'required' : 'disabled';

export const bidNoticeMockEnabled =
	dev || env.PUBLIC_BID_NOTICE_MOCK_ENABLED?.trim().toLowerCase() === 'true';

/** 사용자 웹 주소. 비어 있으면 관리자 화면은 공개 글 경로만 글자로 보여 준다. */
export const userWebBaseUrl = env.PUBLIC_USER_WEB_BASE_URL?.trim().replace(/\/+$/, '') ?? '';
