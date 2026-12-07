import type { AdminRole } from '$lib/features/auth/domain/admin-session';

export type AdminAccountStatus = 'ACTIVE' | 'DISABLED';

export interface AdminAccount {
	id: number;
	email: string;
	role: AdminRole;
	status: AdminAccountStatus;
	createdBy: string;
	createdAt: string;
	updatedAt: string;
}

export interface NewAdminAccount {
	email: string;
	role: AdminRole;
}

/** 역할과 상태 중 바꿀 것만 담는다. Backend는 둘 중 하나 이상을 요구한다. */
export type AdminAccountChange =
	| { role: AdminRole; status?: AdminAccountStatus }
	| { role?: AdminRole; status: AdminAccountStatus };

/** 서버가 만든 임시 비밀번호. 응답에서 한 번만 받고 다시 조회할 수 없다. */
export interface TemporaryPassword {
	temporaryPassword: string;
	/** 이 시각이 지나면 임시 비밀번호로 로그인할 수 없다(발급 후 24시간). */
	expiresAt: string;
}

export const adminAccountStatusLabels: Record<AdminAccountStatus, string> = {
	ACTIVE: '활성',
	DISABLED: '비활성'
};
