import { describe, expect, it } from 'vitest';
import {
	availableDecisions,
	businessIdentityStatusLabel,
	cleanupStateLabel,
	companyVerificationStatusLabel,
	formatBusinessNumber,
	isDeletionProtected
} from './company-registration-dispute';

describe('company registration dispute policy', () => {
	it('allows cancellation only for an appeal', () => {
		expect(availableDecisions('APPEAL_SUBMITTED')).toContain(
			'CANCEL_VERIFICATION_AND_RESTORE_SOURCE'
		);
		expect(availableDecisions('VERIFIED_COMPANY_RESPONSE_OVERDUE')).not.toContain(
			'CANCEL_VERIFICATION_AND_RESTORE_SOURCE'
		);
	});

	it('offers no mutation for a completed case without a current review reason', () => {
		expect(availableDecisions(null)).toEqual([]);
	});

	it('marks only unresolved company states as deletion protected', () => {
		expect(isDeletionProtected('APPEAL_SUBMITTED')).toBe(true);
		expect(isDeletionProtected('REVIEW_PENDING')).toBe(true);
		expect(isDeletionProtected('CLEANUP_COMPLETED')).toBe(false);
		expect(isDeletionProtected('VERIFICATION_CANCELLED')).toBe(false);
	});

	it('formats a normalized business number without changing unknown input', () => {
		expect(formatBusinessNumber('3058178663')).toBe('305-81-78663');
		expect(formatBusinessNumber('unknown')).toBe('unknown');
	});

	it('presents company and cleanup states in operator language', () => {
		expect(companyVerificationStatusLabel.VERIFIED).toBe('인증 완료');
		expect(businessIdentityStatusLabel.UNVERIFIED).toBe('미인증 회사 연결');
		expect(cleanupStateLabel.RETRY_WAIT).toBe('재시도 대기');
	});
});
