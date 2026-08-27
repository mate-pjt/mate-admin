import { describe, expect, it } from 'vitest';
import type { CompanyRegistrationDisputeDetail } from './company-registration-dispute';
import { buildCompanyRegistrationDisputeTimeline } from './company-registration-dispute-timeline';

describe('buildCompanyRegistrationDisputeTimeline', () => {
	it('merges case, contact and decision records in descending time order', () => {
		const detail = fixture();
		const timeline = buildCompanyRegistrationDisputeTimeline(detail);

		expect(timeline.map((item) => item.id)).toEqual([
			'decision-41',
			'contact-31',
			'appeal',
			'rejection',
			'case-created'
		]);
		expect(timeline[0].description).toContain('사용자 안내:');
	});
});

function fixture(): CompanyRegistrationDisputeDetail {
	return {
		case: {
			caseId: '11',
			type: 'CROSS_COMPANY',
			status: 'APPEAL_SUBMITTED',
			currentReviewReason: 'APPEAL_SUBMITTED',
			revision: 3,
			businessNumber: '3058178663',
			initiatedByAccountId: '7',
			createdAt: '2026-08-20T01:00:00Z',
			updatedAt: '2026-08-23T01:00:00Z',
			decisionDueAt: null,
			reviewRequest: null,
			rejection: {
				rejectedByAccountId: '8',
				reason: '소속을 확인할 수 없습니다.',
				rejectedAt: '2026-08-21T01:00:00Z',
				appealDueAt: '2026-08-28T01:00:00Z'
			},
			appeal: { submittedByAccountId: '7', submittedAt: '2026-08-22T01:00:00Z' },
			finalization: null,
			cleanupStartedAt: null,
			cleanupCompletedAt: null
		},
		companies: {
			verified: { id: '1', name: '인증 회사', verificationStatus: 'VERIFIED', deletedAt: null },
			source: { id: '2', name: '기존 회사', verificationStatus: 'UNVERIFIED', deletedAt: null }
		},
		businessIdentity: {
			status: 'VERIFIED',
			verifiedCompanyId: '1',
			unverifiedCompanyId: '2',
			verifiedAt: '2026-08-19T01:00:00Z',
			verificationEvidencePurgedAt: null
		},
		verificationEvidence: {
			evidenceType: 'DOCUMENT',
			documentType: 'BUSINESS_REGISTRATION_CERTIFICATE',
			versionStatus: 'CURRENT',
			detectedDocumentKind: 'BUSINESS_REGISTRATION_CERTIFICATE',
			issueDate: '2026-08-10',
			businessNumberNormalized: '3058178663',
			openingDate: null,
			outcome: 'VERIFIED',
			rejectionReason: null,
			ntsAuthenticityStatus: 'VERIFIED',
			ntsAuthenticityCheckedAt: null,
			ntsBusinessStatus: 'ACTIVE',
			ntsBusinessStatusCheckedAt: null,
			naraLookupStatus: 'VERIFIED',
			naraCheckedAt: null,
			verifiedAt: null
		},
		contacts: {
			items: [
				{
					id: '31',
					type: 'APPEAL',
					actorAccountId: '7',
					message: '재확인 부탁드립니다.',
					createdAt: '2026-08-23T01:00:00Z'
				}
			],
			hasMore: false
		},
		cleanup: null,
		decisions: {
			items: [
				{
					id: '41',
					reviewReason: 'APPEAL_SUBMITTED',
					decision: 'REQUIRE_COMPANY_REVIEW',
					expectedRevision: 2,
					resultRevision: 3,
					actorPrincipal: 'operator@example.com',
					actorOperatorId: '9',
					decisionReason: '담당자 재확인이 필요합니다.',
					userResponse: '재검토를 요청했습니다.',
					decidedAt: '2026-08-24T01:00:00Z'
				}
			],
			hasMore: false
		}
	};
}
