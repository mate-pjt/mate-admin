import { ApiError } from '$lib/api/api-error';

export class CoverageContractError extends Error {
	/** 서버 원문을 노출하지 않고 잘못된 계약의 위치만 남긴다. */
	constructor(readonly field: string) {
		super(`수집 범위 응답 형식이 올바르지 않습니다: ${field}`);
		this.name = 'CoverageContractError';
	}
}
export class CoverageQueryError extends Error {
	/** 잘못된 URL 선택을 다른 날짜나 전체 업무로 조용히 바꾸지 않는다. */
	constructor() {
		super('2000~9998년의 유효한 날짜와 최대 93일 범위, 지원 업무를 선택해주세요.');
		this.name = 'CoverageQueryError';
	}
}
export type CoverageReadErrorKind =
	| 'contract'
	| 'query'
	| 'unauthenticated'
	| 'forbidden'
	| 'not-found'
	| 'conflict'
	| 'rate-limited'
	| 'range-limit'
	| 'server'
	| 'http'
	| 'network';
export interface CoverageReadError {
	kind: CoverageReadErrorKind;
	status: number | null;
	code?: string;
	traceId?: string;
}

/** 조회 실패를 데이터의 UNKNOWN·비활성 설정과 섞지 않고 원래 HTTP 근거로 분류한다. */
export function toCoverageReadError(error: unknown): CoverageReadError {
	if (error instanceof CoverageContractError) return { kind: 'contract', status: null };
	if (error instanceof CoverageQueryError) return { kind: 'query', status: null };
	if (!(error instanceof ApiError)) return { kind: 'network', status: null };
	const kinds: Partial<Record<number, CoverageReadErrorKind>> = {
		401: 'unauthenticated',
		403: 'forbidden',
		404: 'not-found',
		409: 'conflict',
		429: 'rate-limited'
	};
	return {
		kind:
			kinds[error.status] ??
			(error.code === 'NCC008' ? 'range-limit' : error.status >= 500 ? 'server' : 'http'),
		status: error.status,
		code: error.code,
		traceId: error.traceId
	};
}
