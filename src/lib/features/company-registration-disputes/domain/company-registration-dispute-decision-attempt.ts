import type { CompanyRegistrationDisputeDecision } from './company-registration-dispute';

export interface CompanyRegistrationDisputeDecisionInput {
	revision: number;
	decision: CompanyRegistrationDisputeDecision;
	decisionReason: string;
	userResponse: string;
}

export interface CompanyRegistrationDisputeDecisionAttempt {
	fingerprint: string;
	idempotencyKey: string;
}

/** 같은 판정 입력의 전송 재시도에는 기존 key를, 입력이나 revision이 바뀌면 새 key를 배정한다. */
export function decisionAttemptFor(
	current: CompanyRegistrationDisputeDecisionAttempt | null,
	input: CompanyRegistrationDisputeDecisionInput,
	createKey: () => string
): CompanyRegistrationDisputeDecisionAttempt {
	const fingerprint = JSON.stringify([
		input.revision,
		input.decision,
		input.decisionReason.trim(),
		input.userResponse.trim()
	]);
	return current?.fingerprint === fingerprint
		? current
		: { fingerprint, idempotencyKey: createKey() };
}
