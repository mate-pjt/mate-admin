export type CompanyRegistrationDisputeScope = 'ACTION_REQUIRED' | 'COMPLETED';

export type CompanyRegistrationDisputeReviewReason =
	'APPEAL_SUBMITTED' | 'VERIFIED_COMPANY_RESPONSE_OVERDUE';

export type CompanyRegistrationDisputeDecision =
	'KEEP_VERIFIED_COMPANY' | 'REQUIRE_COMPANY_REVIEW' | 'CANCEL_VERIFICATION_AND_RESTORE_SOURCE';

export type CompanyMergeCaseStatus =
	| 'REVIEW_PENDING'
	| 'REJECTED'
	| 'APPEAL_SUBMITTED'
	| 'FINALIZED'
	| 'CLEANUP_PENDING'
	| 'CLEANUP_COMPLETED'
	| 'VERIFICATION_CANCELLED';

export type CompanyMergeContactType = 'APPEAL' | 'INQUIRY';
export type CompanyRegistrationDisputeEvidenceType = 'LEGACY' | 'DOCUMENT' | 'PURGED';

export interface CompanyRegistrationDisputeCompanySummary {
	id: string;
	name: string;
}

export interface CompanyRegistrationDisputeListItem {
	caseId: string;
	reviewReason: CompanyRegistrationDisputeReviewReason;
	caseStatus: CompanyMergeCaseStatus;
	businessNumber: string;
	verifiedCompany: CompanyRegistrationDisputeCompanySummary;
	sourceCompany: CompanyRegistrationDisputeCompanySummary;
	revision: number;
	actionRequiredAt: string | null;
	latestDecision: CompanyRegistrationDisputeDecision | null;
	decidedAt: string | null;
}

export interface CompanyRegistrationDisputePage {
	items: CompanyRegistrationDisputeListItem[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface CompanyRegistrationDisputeListQuery {
	scope: CompanyRegistrationDisputeScope;
	reviewReason: CompanyRegistrationDisputeReviewReason | null;
	page: number;
	size: number;
}

export interface CompanyRegistrationDisputeCaseDetail {
	caseId: string;
	type: 'CROSS_COMPANY' | 'IN_PLACE_MEMBER_REVIEW';
	status: CompanyMergeCaseStatus;
	currentReviewReason: CompanyRegistrationDisputeReviewReason | null;
	revision: number;
	businessNumber: string;
	initiatedByAccountId: string;
	createdAt: string;
	updatedAt: string;
	decisionDueAt: string | null;
	reviewRequest: {
		requestedByAccountId: string;
		requestedAt: string;
		message: string | null;
	} | null;
	rejection: {
		rejectedByAccountId: string;
		reason: string;
		rejectedAt: string;
		appealDueAt: string;
	} | null;
	appeal: { submittedByAccountId: string; submittedAt: string } | null;
	finalization: {
		finalizedByAccountId: string;
		finalizedAt: string;
		finalizedMemberCount: number;
	} | null;
	cleanupStartedAt: string | null;
	cleanupCompletedAt: string | null;
}

export interface CompanyRegistrationDisputeCompanyDetail extends CompanyRegistrationDisputeCompanySummary {
	verificationStatus: string;
	deletedAt: string | null;
}

export interface CompanyRegistrationDisputeVerificationEvidence {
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
}

export interface CompanyRegistrationDisputeContact {
	id: string;
	type: CompanyMergeContactType;
	actorAccountId: string;
	message: string;
	createdAt: string;
}

export interface CompanyRegistrationDisputeDecisionHistoryItem {
	id: string;
	reviewReason: CompanyRegistrationDisputeReviewReason;
	decision: CompanyRegistrationDisputeDecision;
	expectedRevision: number;
	resultRevision: number;
	actorPrincipal: string;
	actorOperatorId: string | null;
	decisionReason: string;
	userResponse: string;
	decidedAt: string;
}

export interface CompanyRegistrationDisputeDetail {
	case: CompanyRegistrationDisputeCaseDetail;
	companies: {
		verified: CompanyRegistrationDisputeCompanyDetail;
		source: CompanyRegistrationDisputeCompanyDetail;
	};
	businessIdentity: {
		status: string;
		verifiedCompanyId: string | null;
		unverifiedCompanyId: string | null;
		verifiedAt: string | null;
		verificationEvidencePurgedAt: string | null;
	};
	verificationEvidence: CompanyRegistrationDisputeVerificationEvidence;
	contacts: { items: CompanyRegistrationDisputeContact[]; hasMore: boolean };
	cleanup: {
		state: string;
		attemptCount: number;
		nextAttemptAt: string | null;
		lastStartedAt: string | null;
		completedAt: string | null;
	} | null;
	decisions: { items: CompanyRegistrationDisputeDecisionHistoryItem[]; hasMore: boolean };
}

export interface CompanyRegistrationDisputeDecisionCommand {
	expectedRevision: number;
	idempotencyKey: string;
	decision: CompanyRegistrationDisputeDecision;
	decisionReason: string;
	userResponse: string;
}

export interface CompanyRegistrationDisputeDecisionResult {
	caseId: string;
	reviewReason: CompanyRegistrationDisputeReviewReason;
	decision: CompanyRegistrationDisputeDecision;
	revision: number;
	status: CompanyMergeCaseStatus;
	decidedAt: string;
	replayed: boolean;
}

export const reviewReasonLabel: Record<CompanyRegistrationDisputeReviewReason, string> = {
	APPEAL_SUBMITTED: '이의제기',
	VERIFIED_COMPANY_RESPONSE_OVERDUE: '응답 지연'
};

export const caseStatusLabel: Record<CompanyMergeCaseStatus, string> = {
	REVIEW_PENDING: '회사 검토 대기',
	REJECTED: '합치기 거절',
	APPEAL_SUBMITTED: '이의제기 접수',
	FINALIZED: '합치기 완료',
	CLEANUP_PENDING: '정리 대기',
	CLEANUP_COMPLETED: '정리 완료',
	VERIFICATION_CANCELLED: '인증 취소'
};

export const decisionLabel: Record<CompanyRegistrationDisputeDecision, string> = {
	KEEP_VERIFIED_COMPANY: '인증 회사 유지',
	REQUIRE_COMPANY_REVIEW: '인증 회사에 재검토 요청',
	CANCEL_VERIFICATION_AND_RESTORE_SOURCE: '잘못된 인증 취소 · 미인증 회사 복구'
};

export const decisionDescription: Record<CompanyRegistrationDisputeDecision, string> = {
	KEEP_VERIFIED_COMPANY:
		'현재 인증 회사를 기준으로 유지하고 보호 중인 원본 회사의 정리를 재개합니다.',
	REQUIRE_COMPANY_REVIEW:
		'기존 구성원 결정과 권한 설정은 유지한 채 인증 회사 담당자에게 다시 검토를 요청하고 7일의 기한을 부여합니다.',
	CANCEL_VERIFICATION_AND_RESTORE_SOURCE:
		'잘못 인증된 회사를 비활성화하고 기존 미인증 회사를 같은 사업자번호의 기준 회사로 복구합니다.'
};

export const companyVerificationStatusLabel: Record<string, string> = {
	LEGACY: '기존 등록 회사',
	UNVERIFIED: '미인증',
	VERIFIED: '인증 완료'
};

export const businessIdentityStatusLabel: Record<string, string> = {
	UNVERIFIED: '미인증 회사 연결',
	VERIFIED: '인증 회사 연결'
};

export const cleanupStateLabel: Record<string, string> = {
	PENDING: '정리 대기',
	PROCESSING: '정리 중',
	RETRY_WAIT: '재시도 대기',
	COMPLETED: '정리 완료'
};

/** 화면이 읽은 심사 사유에 따라 Backend가 허용하는 판정만 선택지로 제공한다. */
export function availableDecisions(
	reason: CompanyRegistrationDisputeReviewReason | null
): CompanyRegistrationDisputeDecision[] {
	if (reason === 'APPEAL_SUBMITTED') {
		return [
			'KEEP_VERIFIED_COMPANY',
			'REQUIRE_COMPANY_REVIEW',
			'CANCEL_VERIFICATION_AND_RESTORE_SOURCE'
		];
	}
	if (reason === 'VERIFIED_COMPANY_RESPONSE_OVERDUE') {
		return ['KEEP_VERIFIED_COMPANY', 'REQUIRE_COMPANY_REVIEW'];
	}
	return [];
}

/** 처리 대기 상태에서 기존 미인증 회사가 자동 삭제되지 않도록 보호되는지 표시한다. */
export function isDeletionProtected(status: CompanyMergeCaseStatus): boolean {
	return status === 'REVIEW_PENDING' || status === 'REJECTED' || status === 'APPEAL_SUBMITTED';
}

export function formatBusinessNumber(value: string): string {
	const digits = value.replace(/\D/g, '');
	return digits.length === 10
		? `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`
		: value;
}
