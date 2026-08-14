import { describe, expect, it, vi } from 'vitest';
import { getJson, postJson } from './http-client';

function fetchResponse(body: unknown, status = 200): typeof fetch {
	return vi.fn(
		async () => new Response(JSON.stringify(body), { status })
	) as unknown as typeof fetch;
}

describe('getJson', () => {
	it('unwraps a successful common response', async () => {
		const fetcher = fetchResponse({ isSuccess: true, data: { value: 7 } });

		await expect(getJson<{ value: number }>(fetcher, '/v1/example')).resolves.toEqual({
			value: 7
		});
		expect(fetcher).toHaveBeenCalledWith('/api/v1/example', {
			method: 'GET',
			credentials: 'same-origin',
			headers: { Accept: 'application/json' },
			body: undefined
		});
	});

	it('preserves backend error metadata without exposing the response body', async () => {
		const fetcher = fetchResponse(
			{
				isSuccess: false,
				data: null,
				code: 'A403',
				message: '관리자 권한이 필요합니다.',
				traceId: 'trace-123'
			},
			403
		);

		const request = getJson(fetcher, '/v1/example');

		await expect(request).rejects.toMatchObject({
			status: 403,
			code: 'A403',
			message: '관리자 권한이 필요합니다.',
			traceId: 'trace-123'
		});
	});

	it('rejects an unreadable response with a safe message', async () => {
		const fetcher = vi.fn(
			async () => new Response('not-json', { status: 502 })
		) as unknown as typeof fetch;

		await expect(getJson(fetcher, '/v1/example')).rejects.toMatchObject({
			status: 502,
			message: '서버 응답을 읽을 수 없습니다.'
		});
	});

	it('sends JSON mutations with same-origin credentials', async () => {
		const fetcher = fetchResponse({ isSuccess: true, data: { accepted: true } });

		await expect(postJson(fetcher, '/v1/admin/example', { reason: 'retry' })).resolves.toEqual({
			accepted: true
		});
		expect(fetcher).toHaveBeenCalledWith('/api/v1/admin/example', {
			method: 'POST',
			credentials: 'same-origin',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ reason: 'retry' })
		});
	});
});
