export const adminPermissions = [
	'COLLECTION_RUN_READ',
	'PROCESSING_JOB_REPROCESS',
	'A_VALUE_REVIEW',
	'REGION_MAPPING_REVIEW',
	'BID_NOTICE_READ',
	'BID_NOTICE_OPERATE',
	'BID_NOTICE_SOURCE_READ',
	'AUDIT_READ',
	'MANUAL_COLLECTION_OPERATE',
	'LICENSE_MAPPING_REVIEW',
	'DATA_QUALITY_READ',
	'ADMIN_ACCESS_MANAGE',
	'OPERATION_POLICY_READ',
	'INCIDENT_READ',
	'BID_COMPANY_MANAGE',
	'CLIENT_COMPANY_MANAGE'
] as const;

export type AdminPermission = (typeof adminPermissions)[number];

export const adminRoles = ['SUPER_ADMIN', 'OPERATOR'] as const;

export type AdminRole = (typeof adminRoles)[number];

export const adminRoleLabels: Record<AdminRole, string> = {
	SUPER_ADMIN: '최고 관리자',
	OPERATOR: '운영자'
};

/**
 * Backend가 정한 역할별 화면 권한이다. 최고 관리자는 모든 화면과 관리자 계정 관리를,
 * 운영자는 관리자 계정 관리를 뺀 모든 화면을 쓴다. 메뉴 표시용일 뿐 최종 판단은 Backend가 한다.
 */
const rolePermissions: Record<AdminRole, readonly AdminPermission[]> = {
	SUPER_ADMIN: adminPermissions,
	OPERATOR: adminPermissions.filter((permission) => permission !== 'ADMIN_ACCESS_MANAGE')
};

/** 알 수 없는 역할은 아무 화면 권한도 주지 않는다. */
export function permissionsForRole(role: string): AdminPermission[] {
	return [...(rolePermissions[role as AdminRole] ?? [])];
}

export interface AdminSession {
	id: string;
	email: string;
	role: AdminRole;
	permissions: AdminPermission[];
}

export const localDevelopmentSession: AdminSession = {
	id: 'local-admin',
	email: 'local@mate.dev',
	role: 'SUPER_ADMIN',
	permissions: permissionsForRole('SUPER_ADMIN')
};

export function hasPermission(session: AdminSession | null, permission: AdminPermission): boolean {
	return session?.permissions.includes(permission) ?? false;
}
