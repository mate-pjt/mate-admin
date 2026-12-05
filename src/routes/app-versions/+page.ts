import { hasPermission } from '$lib/features/auth/domain/admin-session';
import { getWebAppVersion } from '$lib/features/app-versions/api/web-app-version-api';
import { describeWebAppVersionFailure } from '$lib/features/app-versions/domain/web-app-version';
import type { PageLoad } from './$types';

/** 운영 정책 조회 권한이 있으면 현재 웹 버전을 읽는다. 실패하면 안내 문장을 넘기고 저장은 막는다. */
export const load: PageLoad = async ({ parent, fetch }) => {
	const { adminSession } = await parent();
	if (!hasPermission(adminSession, 'OPERATION_POLICY_READ'))
		return { allowed: false, version: null, failure: null };
	try {
		return { allowed: true, version: await getWebAppVersion(fetch), failure: null };
	} catch (error) {
		return { allowed: true, version: null, failure: describeWebAppVersionFailure(error, 'read') };
	}
};
