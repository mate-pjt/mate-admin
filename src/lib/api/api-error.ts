export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly code?: string,
		readonly traceId?: string,
		/** 429 응답에서 Backend가 알려 준 다시 시도까지 기다릴 초. */
		readonly retryAfterSeconds?: number
	) {
		super(message);
		this.name = 'ApiError';
	}
}
