import { toLoadError } from '$lib/api/load-error';
import { listAdminAccounts } from '$lib/features/admin-accounts/api/admin-account-api';
import { hasPermission } from '$lib/features/auth/domain/admin-session';
import type { PageLoad } from './$types';

/**
 * 관리자 계정 관리 권한(최고 관리자)이 있을 때만 계정 목록을 조회한다.
 * 권한이 없으면 조회 없이 권한 없음 화면을, 조회 실패는 공통 오류 화면을 보여 준다.
 */
export const load: PageLoad = async ({ parent, fetch }) => {
	const { adminSession } = await parent();
	if (!hasPermission(adminSession, 'ADMIN_ACCESS_MANAGE'))
		return { allowed: false, accounts: null, loadError: null };
	try {
		return { allowed: true, accounts: await listAdminAccounts(fetch), loadError: null };
	} catch (error) {
		return { allowed: true, accounts: null, loadError: toLoadError(error) };
	}
};
