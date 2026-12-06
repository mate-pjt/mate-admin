import { apiBasePath } from '$lib/app/config/public-config';
import { ApiError } from './api-error';

type Fetch = typeof fetch;
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface CommonResponse<T> {
	isSuccess: boolean;
	data?: T | null;
	code?: string | null;
	message?: string | null;
	traceId?: string | null;
	retryAfterSeconds?: number | null;
}

/**
 * 기존 세션 쿠키로 한 번만 요청하고 공통 응답을 확인한다.
 * 변경 요청의 위조 방지는 브라우저가 붙이는 Origin 헤더로 Backend가 판단하므로 별도 토큰을 보내지 않는다.
 * GET·POST·PUT·PATCH는 data가 필수이며 DELETE만 HTTP 200의 data 없는 성공을 허용한다.
 * 읽을 수 없는 응답이나 실패 응답은 오류로 전달하며 변경 요청을 재전송하지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param path 공통 API 기본 경로 뒤에 붙일 요청 경로
 * @param options HTTP 메서드와 선택적인 query·JSON 본문
 * @returns 검증된 data. DELETE는 삭제 성공을 확인한 뒤 값 없이 완료한다.
 */
function requestJson<T>(
	fetcher: Fetch,
	path: string,
	options: { method: Exclude<HttpMethod, 'DELETE'>; searchParams?: URLSearchParams; body?: unknown }
): Promise<T>;
function requestJson(
	fetcher: Fetch,
	path: string,
	options: { method: 'DELETE'; searchParams: URLSearchParams }
): Promise<void>;
async function requestJson<T>(
	fetcher: Fetch,
	path: string,
	options: {
		method: HttpMethod;
		searchParams?: URLSearchParams;
		body?: unknown;
	}
): Promise<T | void> {
	const url = `${apiBasePath}${path}${options.searchParams?.size ? `?${options.searchParams}` : ''}`;
	const response = await fetcher(url, {
		method: options.method,
		credentials: 'same-origin',
		headers: {
			Accept: 'application/json',
			...(options.body === undefined ? {} : { 'Content-Type': 'application/json' })
		},
		body: options.body === undefined ? undefined : JSON.stringify(options.body)
	});

	let envelope: CommonResponse<T> | undefined;

	try {
		envelope = (await response.json()) as CommonResponse<T>;
	} catch {
		throw new ApiError('서버 응답을 읽을 수 없습니다.', response.status);
	}

	if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
		throw new ApiError('서버 응답을 읽을 수 없습니다.', response.status);
	}

	const validData =
		options.method === 'DELETE'
			? response.status === 200 && !('data' in envelope)
			: envelope.data != null;
	if (!response.ok || envelope.isSuccess !== true || !validData) {
		throw new ApiError(
			(typeof envelope.message === 'string' && envelope.message.trim()) ||
				'요청을 처리하지 못했습니다.',
			response.status,
			typeof envelope.code === 'string' ? envelope.code : undefined,
			typeof envelope.traceId === 'string' ? envelope.traceId : undefined,
			typeof envelope.retryAfterSeconds === 'number' ? envelope.retryAfterSeconds : undefined
		);
	}

	if (options.method === 'DELETE') return;
	return envelope.data!;
}

/** 경로와 선택 query로 조회하고 data를 반환한다. data 누락·실패 응답은 오류로 전달한다. */
export function getJson<T>(
	fetcher: Fetch,
	path: string,
	searchParams?: URLSearchParams
): Promise<T> {
	return requestJson<T>(fetcher, path, { method: 'GET', searchParams });
}

/** 경로에 선택 JSON 본문을 보내고 data가 있는 처리 결과를 반환한다. 실패 시 재전송하지 않는다. */
export function postJson<T>(fetcher: Fetch, path: string, body?: unknown): Promise<T> {
	return requestJson<T>(fetcher, path, { method: 'POST', body });
}

/**
 * 새 내용을 JSON으로 한 번 전송한다. 통신·응답 오류는 호출자에게 전달하며 재전송하지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param path 공통 API 기본 경로 뒤에 붙일 수정 대상 경로
 * @param body 수정할 내용을 담은 JSON 본문
 * @returns data가 있는 성공 응답으로 확인한 저장 결과
 */
export function putJson<T>(fetcher: Fetch, path: string, body: unknown): Promise<T> {
	return requestJson<T>(fetcher, path, { method: 'PUT', body });
}

/**
 * 바꿀 필드만 JSON으로 한 번 전송한다. 통신·응답 오류는 호출자에게 전달하며 재전송하지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param path 공통 API 기본 경로 뒤에 붙일 수정 대상 경로
 * @param body 바꿀 필드만 담은 JSON 본문
 * @returns data가 있는 성공 응답으로 확인한 수정 결과
 */
export function patchJson<T>(fetcher: Fetch, path: string, body: unknown): Promise<T> {
	return requestJson<T>(fetcher, path, { method: 'PATCH', body });
}

/**
 * 삭제를 한 번 요청한다. 통신 실패 또는 HTTP 200·성공 표시·data 생략과 다른 응답은 오류로 전달한다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param path 공통 API 기본 경로 뒤에 붙일 삭제 대상 경로
 * @param searchParams 사용자가 확인한 기대 버전 등의 query. JSON 본문으로 보내지 않는다.
 * @returns 삭제 성공을 확인하면 값 없이 완료한다. 규칙이나 삭제 이력을 반환하지 않는다.
 */
export async function deleteJson(
	fetcher: Fetch,
	path: string,
	searchParams: URLSearchParams
): Promise<void> {
	await requestJson(fetcher, path, { method: 'DELETE', searchParams });
}
