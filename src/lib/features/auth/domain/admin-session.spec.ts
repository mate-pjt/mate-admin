import { describe, expect, it } from 'vitest';
import { hasPermission, localDevelopmentSession } from './admin-session';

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
});
