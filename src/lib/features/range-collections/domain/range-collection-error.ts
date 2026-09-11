import { ApiError } from '$lib/api/api-error';

export class RangeContractError extends Error {
	/** 응답의 원문·사유를 오류 문장에 넣지 않고 잘못된 필드 위치만 기록한다. */
	constructor(readonly field: string) {
		super(`범위 수집 응답 형식이 올바르지 않습니다: ${field}`);
		this.name = 'RangeContractError';
	}
}
export class RangeInputError extends Error {
	/** 보내지 않은 잘못된 입력을 접수 실패나 다른 기본 선택으로 바꾸지 않는다. */
	constructor(readonly field: string) {
		super(`범위 수집 입력을 확인해주세요: ${field}`);
		this.name = 'RangeInputError';
	}
}
export type RangeErrorContext = 'preview' | 'create' | 'read' | 'recovery';
export type RangeErrorKind =
	| 'input'
	| 'contract'
	| 'limit'
	| 'disabled'
	| 'preview-expired'
	| 'stale-plan'
	| 'key-conflict'
	| 'no-executable-targets'
	| 'rate-limited'
	| 'not-found'
	| 'invalid-history'
	| 'unauthenticated'
	| 'forbidden'
	| 'conflict'
	| 'server'
	| 'http'
	| 'network';
export interface RangeError {
	kind: RangeErrorKind;
	status: number | null;
	code?: string;
	traceId?: string;
	/** 복구 404나 접수 응답 유실은 실패 확정이 아니며 새 키 재접수의 근거로 쓰면 안 된다. */
	acceptance: 'not-sent' | 'rejected' | 'unknown' | 'not-applicable';
}
const codes: Record<string, { status: number; kind: RangeErrorKind }> = {
	NRC001: { status: 400, kind: 'input' },
	NRC002: { status: 400, kind: 'limit' },
	NRC003: { status: 409, kind: 'disabled' },
	NRC004: { status: 409, kind: 'preview-expired' },
	NRC005: { status: 409, kind: 'stale-plan' },
	NRC006: { status: 409, kind: 'key-conflict' },
	NRC007: { status: 409, kind: 'no-executable-targets' },
	NRC008: { status: 429, kind: 'rate-limited' },
	NRC009: { status: 404, kind: 'not-found' },
	NRC010: { status: 409, kind: 'invalid-history' }
};
/** 공개 HTTP/code만 분류한다. 요청 결과가 불명확하면 원래 UUID와 본문을 보존해야 하며 자동 재전송하지 않는다. */
export function toRangeError(error: unknown, context: RangeErrorContext): RangeError {
	if (error instanceof RangeInputError)
		return { kind: 'input', status: null, acceptance: 'not-sent' };
	const acceptance = context === 'create' || context === 'recovery' ? 'unknown' : 'not-applicable';
	if (error instanceof RangeContractError) return { kind: 'contract', status: null, acceptance };
	if (!(error instanceof ApiError)) return { kind: 'network', status: null, acceptance };
	const matched = error.code ? codes[error.code] : undefined;
	const statusKinds: Partial<Record<number, RangeErrorKind>> = {
		401: 'unauthenticated',
		403: 'forbidden',
		404: 'not-found',
		409: 'conflict',
		429: 'rate-limited'
	};
	return {
		kind:
			matched?.status === error.status
				? matched.kind
				: (statusKinds[error.status] ??
					(error.status >= 500
						? 'server'
						: error.status >= 200 && error.status < 300
							? 'contract'
							: 'http')),
		status: error.status,
		code: error.code,
		traceId: error.traceId,
		acceptance:
			context === 'create' && error.status >= 400 && error.status < 500 && error.status !== 408
				? 'rejected'
				: acceptance
	};
}
