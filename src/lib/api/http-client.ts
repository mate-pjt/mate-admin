import { apiBasePath } from '$lib/app/config/public-config';
import { ApiError } from './api-error';

type Fetch = typeof fetch;
type HttpMethod = 'GET' | 'POST';
let csrfToken: string | null = null;

interface CommonResponse<T> {
	isSuccess: boolean;
	data?: T | null;
	code?: string | null;
	message?: string | null;
	traceId?: string | null;
}

async function requestJson<T>(
	fetcher: Fetch,
	path: string,
	options: {
		method: HttpMethod;
		searchParams?: URLSearchParams;
		body?: unknown;
	}
): Promise<T> {
	const url = `${apiBasePath}${path}${options.searchParams?.size ? `?${options.searchParams}` : ''}`;
	const response = await fetcher(url, {
		method: options.method,
		credentials: 'same-origin',
		headers: {
			Accept: 'application/json',
			...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
			...(options.method === 'POST' && csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
		},
		body: options.body === undefined ? undefined : JSON.stringify(options.body)
	});

	let envelope: CommonResponse<T> | undefined;

	try {
		envelope = (await response.json()) as CommonResponse<T>;
	} catch {
		throw new ApiError('서버 응답을 읽을 수 없습니다.', response.status);
	}

	if (!response.ok || !envelope.isSuccess || envelope.data == null) {
		throw new ApiError(
			envelope.message?.trim() || '요청을 처리하지 못했습니다.',
			response.status,
			envelope.code ?? undefined,
			envelope.traceId ?? undefined
		);
	}

	return envelope.data;
}

export function getJson<T>(
	fetcher: Fetch,
	path: string,
	searchParams?: URLSearchParams
): Promise<T> {
	return requestJson(fetcher, path, { method: 'GET', searchParams });
}

export function postJson<T>(fetcher: Fetch, path: string, body?: unknown): Promise<T> {
	return requestJson(fetcher, path, { method: 'POST', body });
}

export function setCsrfToken(value: string | null): void {
	csrfToken = value;
}
