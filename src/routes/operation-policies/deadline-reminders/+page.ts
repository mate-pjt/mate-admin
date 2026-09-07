import { hasPermission } from '$lib/features/auth/domain/admin-session';
import { getDeadlineReminderRules } from '$lib/features/bid-deadline-reminders/api/deadline-reminder-api';
import { describeReminderFailure } from '$lib/features/bid-deadline-reminders/domain/deadline-reminder-error';
import type { PageLoad } from './$types';

/** 부모 세션의 기존 조회 권한으로 화면 접근을 표시하고 실제 규칙을 조회한다. Backend가 최종 권한을 판단한다. */
export const load: PageLoad = async ({ parent, fetch }) => {
	const { adminSession } = await parent();
	if (!hasPermission(adminSession, 'OPERATION_POLICY_READ'))
		return { allowed: false, rules: null, failure: null };
	try {
		return { allowed: true, rules: await getDeadlineReminderRules(fetch), failure: null };
	} catch (error) {
		return { allowed: true, rules: null, failure: describeReminderFailure(error, 'read') };
	}
};
