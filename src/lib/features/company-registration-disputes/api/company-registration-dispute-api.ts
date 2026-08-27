import { getJson, postJson } from '$lib/api/http-client';
import type {
	CompanyMergeCaseStatus,
	CompanyMergeContactType,
	CompanyRegistrationDisputeDecision,
	CompanyRegistrationDisputeDecisionCommand,
	CompanyRegistrationDisputeDecisionResult,
	CompanyRegistrationDisputeDetail,
	CompanyRegistrationDisputeEvidenceType,
	CompanyRegistrationDisputeListQuery,
	CompanyRegistrationDisputePage,
	CompanyRegistrationDisputeReviewReason
} from '../domain/company-registration-dispute';

type Fetch = typeof fetch;
type Identifier = string | number;

const PATH = '/v1/admin/company-registration-disputes';

interface CompanyDto {
	id: Identifier;
	name: string;
	verificationStatus?: string;
	deletedAt?: string | null;
}

interface ListItemDto {
	caseId: Identifier;
	reviewReason: CompanyRegistrationDisputeReviewReason;
	caseStatus: CompanyMergeCaseStatus;
	businessNumber: string;
	verifiedCompany: CompanyDto;
	sourceCompany: CompanyDto;
	revision: number;
	actionRequiredAt: string | null;
	latestDecision: CompanyRegistrationDisputeDecision | null;
	decidedAt: string | null;
}

interface PageDto {
	items: ListItemDto[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

interface DetailDto {
	case: {
		caseId: Identifier;
		type: 'CROSS_COMPANY' | 'IN_PLACE_MEMBER_REVIEW';
		status: CompanyMergeCaseStatus;
		currentReviewReason: CompanyRegistrationDisputeReviewReason | null;
		revision: number;
		businessNumber: string;
		initiatedByAccountId: Identifier;
		createdAt: string;
		updatedAt: string;
		decisionDueAt: string | null;
		reviewRequest: {
			requestedByAccountId: Identifier;
			requestedAt: string;
			message: string | null;
		} | null;
		rejection: {
			rejectedByAccountId: Identifier;
			reason: string;
			rejectedAt: string;
			appealDueAt: string;
		} | null;
		appeal: { submittedByAccountId: Identifier; submittedAt: string } | null;
		finalization: {
			finalizedByAccountId: Identifier;
			finalizedAt: string;
			finalizedMemberCount: number;
		} | null;
		cleanupStartedAt: string | null;
		cleanupCompletedAt: string | null;
	};
	companies: { verified: CompanyDto; source: CompanyDto };
	businessIdentity: {
		status: string;
		verifiedCompanyId: Identifier | null;
		unverifiedCompanyId: Identifier | null;
		verifiedAt: string | null;
		verificationEvidencePurgedAt: string | null;
	};
	verificationEvidence: {
		evidenceType: CompanyRegistrationDisputeEvidenceType;
		documentType: string | null;
		versionStatus: string | null;
		detectedDocumentKind: string | null;
		issueDate: string | null;
		businessNumberNormalized: string | null;
		openingDate: string | null;
		outcome: string | null;
		rejectionReason: string | null;
		ntsAuthenticityStatus: string | null;
		ntsAuthenticityCheckedAt: string | null;
		ntsBusinessStatus: string | null;
		ntsBusinessStatusCheckedAt: string | null;
		naraLookupStatus: string | null;
		naraCheckedAt: string | null;
		verifiedAt: string | null;
	};
	contacts: {
		items: Array<{
			id: Identifier;
			type: CompanyMergeContactType;
			actorAccountId: Identifier;
			message: string;
			createdAt: string;
		}>;
		hasMore: boolean;
	};
	cleanup: {
		state: string;
		attemptCount: number;
		nextAttemptAt: string | null;
		lastStartedAt: string | null;
		completedAt: string | null;
	} | null;
	decisions: {
		items: Array<{
			id: Identifier;
			reviewReason: CompanyRegistrationDisputeReviewReason;
			decision: CompanyRegistrationDisputeDecision;
			expectedRevision: number;
			resultRevision: number;
			actorPrincipal: string;
			actorOperatorId: Identifier | null;
			decisionReason: string;
			userResponse: string;
			decidedAt: string;
		}>;
		hasMore: boolean;
	};
}

interface DecisionResultDto extends Omit<CompanyRegistrationDisputeDecisionResult, 'caseId'> {
	caseId: Identifier;
}

/** URL에 보존된 범위·사유·page를 Backend의 server-side pagination query로 보낸다. */
export async function getCompanyRegistrationDisputes(
	fetcher: Fetch,
	query: CompanyRegistrationDisputeListQuery
): Promise<CompanyRegistrationDisputePage> {
	const searchParams = new URLSearchParams({
		scope: query.scope,
		page: String(query.page),
		size: String(query.size)
	});
	if (query.reviewReason) searchParams.set('reviewReason', query.reviewReason);
	const dto = await getJson<PageDto>(fetcher, PATH, searchParams);
	return {
		...dto,
		items: dto.items.map((item) => ({
			...item,
			caseId: String(item.caseId),
			verifiedCompany: { id: String(item.verifiedCompany.id), name: item.verifiedCompany.name },
			sourceCompany: { id: String(item.sourceCompany.id), name: item.sourceCompany.name }
		}))
	};
}

/** 민감 원본 대신 Backend가 제한한 회사·인증·문의·정리·판정 section만 화면 model로 옮긴다. */
export async function getCompanyRegistrationDispute(
	fetcher: Fetch,
	caseId: string
): Promise<CompanyRegistrationDisputeDetail> {
	const dto = await getJson<DetailDto>(fetcher, `${PATH}/${encodeURIComponent(caseId)}`);
	return {
		case: {
			...dto.case,
			caseId: String(dto.case.caseId),
			initiatedByAccountId: String(dto.case.initiatedByAccountId),
			reviewRequest: dto.case.reviewRequest
				? {
						...dto.case.reviewRequest,
						requestedByAccountId: String(dto.case.reviewRequest.requestedByAccountId)
					}
				: null,
			rejection: dto.case.rejection
				? {
						...dto.case.rejection,
						rejectedByAccountId: String(dto.case.rejection.rejectedByAccountId)
					}
				: null,
			appeal: dto.case.appeal
				? {
						...dto.case.appeal,
						submittedByAccountId: String(dto.case.appeal.submittedByAccountId)
					}
				: null,
			finalization: dto.case.finalization
				? {
						...dto.case.finalization,
						finalizedByAccountId: String(dto.case.finalization.finalizedByAccountId)
					}
				: null
		},
		companies: {
			verified: mapCompany(dto.companies.verified),
			source: mapCompany(dto.companies.source)
		},
		businessIdentity: {
			...dto.businessIdentity,
			verifiedCompanyId: identifierOrNull(dto.businessIdentity.verifiedCompanyId),
			unverifiedCompanyId: identifierOrNull(dto.businessIdentity.unverifiedCompanyId)
		},
		verificationEvidence: dto.verificationEvidence,
		contacts: {
			...dto.contacts,
			items: dto.contacts.items.map((item) => ({
				...item,
				id: String(item.id),
				actorAccountId: String(item.actorAccountId)
			}))
		},
		cleanup: dto.cleanup,
		decisions: {
			...dto.decisions,
			items: dto.decisions.items.map((item) => ({
				...item,
				id: String(item.id),
				actorOperatorId: identifierOrNull(item.actorOperatorId)
			}))
		}
	};
}

/** 화면 revision과 재시도용 key를 함께 보내 중복 또는 오래된 운영 판정을 Backend가 거부하도록 한다. */
export async function decideCompanyRegistrationDispute(
	fetcher: Fetch,
	caseId: string,
	command: CompanyRegistrationDisputeDecisionCommand
): Promise<CompanyRegistrationDisputeDecisionResult> {
	const dto = await postJson<DecisionResultDto>(
		fetcher,
		`${PATH}/${encodeURIComponent(caseId)}/decisions`,
		command
	);
	return { ...dto, caseId: String(dto.caseId) };
}

function mapCompany(dto: CompanyDto) {
	return {
		id: String(dto.id),
		name: dto.name,
		verificationStatus: dto.verificationStatus ?? 'UNKNOWN',
		deletedAt: dto.deletedAt ?? null
	};
}

function identifierOrNull(value: Identifier | null): string | null {
	return value == null ? null : String(value);
}
