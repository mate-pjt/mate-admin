import { describe, expect, it } from 'vitest';
import {
	adminPermissions,
	hasPermission,
	localDevelopmentSession,
	permissionsForRole
} from './admin-session';

describe('administrator permissions', () => {
	it('does not grant missing or anonymous permissions', () => {
		expect(hasPermission(null, 'AUDIT_READ')).toBe(false);
		expect(
			hasPermission(
				{ ...localDevelopmentSession, permissions: ['COLLECTION_RUN_READ'] },
				'PROCESSING_JOB_REPROCESS'
			)
		).toBe(false);
	});

	it('gives a super admin every permission', () => {
		expect(permissionsForRole('SUPER_ADMIN')).toEqual([...adminPermissions]);
	});

	it('gives an operator every permission except admin account management', () => {
		const permissions = permissionsForRole('OPERATOR');
		expect(permissions).not.toContain('ADMIN_ACCESS_MANAGE');
		expect(permissions).toEqual(
			adminPermissions.filter((permission) => permission !== 'ADMIN_ACCESS_MANAGE')
		);
	});

	it('gives an unknown role no permission', () => {
		expect(permissionsForRole('VIEWER')).toEqual([]);
	});
});
