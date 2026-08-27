import { describe, expect, it, vi } from 'vitest';
import { decisionAttemptFor } from './company-registration-dispute-decision-attempt';

const input = {
	revision: 3,
	decision: 'KEEP_VERIFIED_COMPANY' as const,
	decisionReason: '인증 근거 확인',
	userResponse: '인증 회사를 유지합니다.'
};

describe('decisionAttemptFor', () => {
	it('reuses the idempotency key for the same normalized input', () => {
		const createKey = vi.fn(() => 'first-key');
		const first = decisionAttemptFor(null, input, createKey);
		const retry = decisionAttemptFor(
			first,
			{ ...input, decisionReason: ' 인증 근거 확인 ' },
			createKey
		);

		expect(retry).toBe(first);
		expect(createKey).toHaveBeenCalledTimes(1);
	});

	it('rotates the key when the revision or decision input changes', () => {
		const createKey = vi.fn().mockReturnValueOnce('first-key').mockReturnValueOnce('second-key');
		const first = decisionAttemptFor(null, input, createKey);
		const next = decisionAttemptFor(first, { ...input, revision: 4 }, createKey);

		expect(next.idempotencyKey).toBe('second-key');
		expect(next.fingerprint).not.toBe(first.fingerprint);
	});
});
