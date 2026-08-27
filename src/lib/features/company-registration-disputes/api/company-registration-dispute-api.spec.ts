import { describe, expect, it, vi } from 'vitest';
import {
	decideCompanyRegistrationDispute,
	getCompanyRegistrationDispute,
	getCompanyRegistrationDisputes
} from './company-registration-dispute-api';

function fetchResponse(data: unknown): typeof fetch {
	return vi.fn(
		async () => new Response(JSON.stringify({ isSuccess: true, data }), { status: 200 })
	) as unknown as typeof fetch;
}

describe('company registration dispute API', () => {
	it('sends URL filters and maps transport identifiers to view strings', async () => {
		const fetcher = fetchResponse({
			items: [
				{
					caseId: 41,
					reviewReason: 'APPEAL_SUBMITTED',
					caseStatus: 'APPEAL_SUBMITTED',
					businessNumber: '3058178663',
					verifiedCompany: { id: 71, name: '인증 회사' },
					sourceCompany: { id: 72, name: '원본 회사' },
					revision: 3,
					actionRequiredAt: '2026-08-27T10:00:00Z',
					latestDecision: null,
					decidedAt: null
				}
			],
			page: 1,
			size: 20,
			totalElements: 21,
			totalPages: 2,
			hasNext: false
		});

		const page = await getCompanyRegistrationDisputes(fetcher, {
			scope: 'ACTION_REQUIRED',
			reviewReason: 'APPEAL_SUBMITTED',
			page: 1,
			size: 20
		});

		expect(page.items[0]).toMatchObject({
			caseId: '41',
			verifiedCompany: { id: '71' },
			sourceCompany: { id: '72' }
		});
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/company-registration-disputes?scope=ACTION_REQUIRED&page=1&size=20&reviewReason=APPEAL_SUBMITTED',
			expect.objectContaining({ method: 'GET' })
		);
	});

	it('maps every identifier exposed by the bounded detail response', async () => {
		const fetcher = fetchResponse(detailDto());
		const detail = await getCompanyRegistrationDispute(fetcher, '41');

		expect(detail.case).toMatchObject({
			caseId: '41',
			initiatedByAccountId: '101',
			reviewRequest: { requestedByAccountId: '102' },
			appeal: { submittedByAccountId: '103' }
		});
		expect(detail.companies.verified.id).toBe('71');
		expect(detail.businessIdentity.verifiedCompanyId).toBe('71');
		expect(detail.contacts.items[0]).toMatchObject({ id: '201', actorAccountId: '103' });
		expect(detail.decisions.items[0]).toMatchObject({ id: '301', actorOperatorId: '9' });
	});

	it('posts revision, idempotency key, decision reason and user response unchanged', async () => {
		const fetcher = fetchResponse({
			caseId: 41,
			reviewReason: 'APPEAL_SUBMITTED',
			decision: 'KEEP_VERIFIED_COMPANY',
			revision: 4,
			status: 'CLEANUP_PENDING',
			decidedAt: '2026-08-28T01:00:00Z',
			replayed: false
		});
		const command = {
			expectedRevision: 3,
			idempotencyKey: '11111111-1111-4111-8111-111111111111',
			decision: 'KEEP_VERIFIED_COMPANY' as const,
			decisionReason: '인증 근거가 유효합니다.',
			userResponse: '현재 인증 회사를 유지합니다.'
		};

		await expect(decideCompanyRegistrationDispute(fetcher, '41', command)).resolves.toMatchObject({
			caseId: '41',
			revision: 4
		});
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/company-registration-disputes/41/decisions',
			expect.objectContaining({ method: 'POST', body: JSON.stringify(command) })
		);
	});
});

function detailDto() {
	return {
		case: {
			caseId: 41,
			type: 'CROSS_COMPANY',
			status: 'APPEAL_SUBMITTED',
			currentReviewReason: 'APPEAL_SUBMITTED',
			revision: 3,
			businessNumber: '3058178663',
			initiatedByAccountId: 101,
			createdAt: '2026-08-20T01:00:00Z',
			updatedAt: '2026-08-27T01:00:00Z',
			decisionDueAt: '2026-08-27T01:00:00Z',
			reviewRequest: {
				requestedByAccountId: 102,
				requestedAt: '2026-08-21T01:00:00Z',
				message: '확인'
			},
			rejection: null,
			appeal: { submittedByAccountId: 103, submittedAt: '2026-08-27T01:00:00Z' },
			finalization: null,
			cleanupStartedAt: null,
			cleanupCompletedAt: null
		},
		companies: {
			verified: { id: 71, name: '인증 회사', verificationStatus: 'VERIFIED', deletedAt: null },
			source: { id: 72, name: '원본 회사', verificationStatus: 'UNVERIFIED', deletedAt: null }
		},
		businessIdentity: {
			status: 'VERIFIED',
			verifiedCompanyId: 71,
			unverifiedCompanyId: 72,
			verifiedAt: '2026-08-20T01:00:00Z',
			verificationEvidencePurgedAt: null
		},
		verificationEvidence: {
			evidenceType: 'DOCUMENT',
			documentType: 'BUSINESS_REGISTRATION_CERTIFICATE',
			versionStatus: 'ACTIVE',
			detectedDocumentKind: 'BUSINESS_REGISTRATION_CERTIFICATE',
			issueDate: '2026-08-10',
			businessNumberNormalized: '3058178663',
			openingDate: '2009-02-01',
			outcome: 'VERIFIED',
			rejectionReason: null,
			ntsAuthenticityStatus: 'MATCHED',
			ntsAuthenticityCheckedAt: '2026-08-20T01:00:00Z',
			ntsBusinessStatus: 'ACTIVE',
			ntsBusinessStatusCheckedAt: '2026-08-20T01:00:00Z',
			naraLookupStatus: 'FOUND',
			naraCheckedAt: '2026-08-20T01:00:00Z',
			verifiedAt: '2026-08-20T01:00:00Z'
		},
		contacts: {
			items: [
				{
					id: 201,
					type: 'APPEAL',
					actorAccountId: 103,
					message: '잘못된 인증입니다.',
					createdAt: '2026-08-27T01:00:00Z'
				}
			],
			hasMore: false
		},
		cleanup: null,
		decisions: {
			items: [
				{
					id: 301,
					reviewReason: 'APPEAL_SUBMITTED',
					decision: 'REQUIRE_COMPANY_REVIEW',
					expectedRevision: 1,
					resultRevision: 2,
					actorPrincipal: 'admin',
					actorOperatorId: 9,
					decisionReason: '재확인',
					userResponse: '확인 중입니다.',
					decidedAt: '2026-08-26T01:00:00Z'
				}
			],
			hasMore: false
		}
	};
}
