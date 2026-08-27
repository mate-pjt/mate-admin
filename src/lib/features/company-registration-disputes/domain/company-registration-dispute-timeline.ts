import {
	caseStatusLabel,
	decisionLabel,
	reviewReasonLabel,
	type CompanyRegistrationDisputeDetail
} from './company-registration-dispute';

export interface CompanyRegistrationDisputeTimelineItem {
	id: string;
	at: string;
	title: string;
	description: string;
	tone: 'neutral' | 'info' | 'warning' | 'danger' | 'success';
}

/** 서로 다른 section으로 전달된 사건·문의·판정 기록을 관리자가 읽을 하나의 시간순 흐름으로 합친다. */
export function buildCompanyRegistrationDisputeTimeline(
	detail: CompanyRegistrationDisputeDetail
): CompanyRegistrationDisputeTimelineItem[] {
	const items: CompanyRegistrationDisputeTimelineItem[] = [
		{
			id: 'case-created',
			at: detail.case.createdAt,
			title: '회사 합치기 사건 생성',
			description: `계정 #${detail.case.initiatedByAccountId}에서 같은 사업자번호의 회사 연결을 시작했습니다.`,
			tone: 'neutral'
		}
	];

	if (detail.case.reviewRequest) {
		items.push({
			id: 'review-request',
			at: detail.case.reviewRequest.requestedAt,
			title: '인증 회사에 검토 요청',
			description:
				detail.case.reviewRequest.message ??
				`계정 #${detail.case.reviewRequest.requestedByAccountId}에서 검토를 요청했습니다.`,
			tone: 'info'
		});
	}

	if (detail.case.rejection) {
		items.push({
			id: 'rejection',
			at: detail.case.rejection.rejectedAt,
			title: '회사 합치기 거절',
			description: detail.case.rejection.reason,
			tone: 'warning'
		});
	}

	if (detail.case.appeal) {
		items.push({
			id: 'appeal',
			at: detail.case.appeal.submittedAt,
			title: '이의제기 접수',
			description: `계정 #${detail.case.appeal.submittedByAccountId}에서 이의제기를 제출했습니다.`,
			tone: 'danger'
		});
	}

	if (detail.case.finalization) {
		items.push({
			id: 'finalization',
			at: detail.case.finalization.finalizedAt,
			title: '회사 합치기 완료',
			description: `${detail.case.finalization.finalizedMemberCount}명의 구성원 처리가 완료되었습니다.`,
			tone: 'success'
		});
	}

	if (detail.case.cleanupStartedAt) {
		items.push({
			id: 'cleanup-started',
			at: detail.case.cleanupStartedAt,
			title: '원본 회사 정리 시작',
			description: '보호가 끝난 기존 미인증 회사의 정리를 시작했습니다.',
			tone: 'info'
		});
	}

	if (detail.case.cleanupCompletedAt) {
		items.push({
			id: 'cleanup-completed',
			at: detail.case.cleanupCompletedAt,
			title: '원본 회사 정리 완료',
			description: caseStatusLabel.CLEANUP_COMPLETED,
			tone: 'success'
		});
	}

	for (const contact of detail.contacts.items) {
		items.push({
			id: `contact-${contact.id}`,
			at: contact.createdAt,
			title: contact.type === 'APPEAL' ? '이의제기 내용' : '사용자 문의',
			description: contact.message,
			tone: contact.type === 'APPEAL' ? 'danger' : 'neutral'
		});
	}

	for (const decision of detail.decisions.items) {
		items.push({
			id: `decision-${decision.id}`,
			at: decision.decidedAt,
			title: decisionLabel[decision.decision],
			description: `${reviewReasonLabel[decision.reviewReason]} · ${decision.decisionReason}\n사용자 안내: ${decision.userResponse}`,
			tone:
				decision.decision === 'CANCEL_VERIFICATION_AND_RESTORE_SOURCE'
					? 'danger'
					: decision.decision === 'REQUIRE_COMPANY_REVIEW'
						? 'warning'
						: 'success'
		});
	}

	return items.sort((left, right) => Date.parse(right.at) - Date.parse(left.at));
}
