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

export interface AdminSession {
	user: {
		id: string;
		email: string;
		name: string;
	};
	roles: string[];
	permissions: AdminPermission[];
	csrfToken: string | null;
	expiresAt: string | null;
}

export const localDevelopmentSession: AdminSession = {
	user: {
		id: 'local-admin',
		email: 'local@mate.dev',
		name: '로컬 관리자'
	},
	roles: ['ADMIN'],
	permissions: [...adminPermissions],
	csrfToken: null,
	expiresAt: null
};

export function hasPermission(session: AdminSession | null, permission: AdminPermission): boolean {
	return session?.permissions.includes(permission) ?? false;
}
