export type LicenseReviewStatus = 'NEEDS_REVIEW' | 'APPROVED' | 'REJECTED' | 'AUTO_MAPPED';
export type LicenseMatchReason =
	'AMBIGUOUS_NAME' | 'UNMAPPED' | 'MULTIPLE_CODES' | 'SOURCE_CHANGED';

export interface LicenseMappingCandidate {
	id: string;
	rawName: string;
	sourceNoticeNo: string;
	sourceText: string;
	groupOperator: 'AND' | 'OR';
	status: LicenseReviewStatus;
	reason: LicenseMatchReason;
	candidates: Array<{ code: string; name: string; score: number; evidence: string }>;
	occurrenceCount: number;
	firstSeenAt: string;
	lastSeenAt: string;
}

export const reviewStatusLabel: Record<LicenseReviewStatus, string> = {
	NEEDS_REVIEW: '검토 필요',
	APPROVED: '승인',
	REJECTED: '제외',
	AUTO_MAPPED: '자동 매핑'
};
export const matchReasonLabel: Record<LicenseMatchReason, string> = {
	AMBIGUOUS_NAME: '이름 모호',
	UNMAPPED: '매핑 없음',
	MULTIPLE_CODES: '복수 코드 후보',
	SOURCE_CHANGED: '원문 변경'
};
