import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteJson, getJson, patchJson, postJson, putJson, setCsrfToken } from './http-client';
import { ApiError } from './api-error';

afterEach(() => setCsrfToken(null));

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

describe('mutation and required data contracts', () => {
	it('replaces and clears session CSRF without leaking it to GET', async () => {
		const fetcher = fetchResponse({ isSuccess: true, data: [] });
		for (const token of ['first-session', 'second-session', null]) {
			setCsrfToken(token);
			await putJson(fetcher, '/v1/example', {});
			expect(vi.mocked(fetcher).mock.lastCall?.[1]?.headers).toEqual({
				Accept: 'application/json',
				'Content-Type': 'application/json',
				...(token ? { 'X-CSRF-Token': token } : {})
			});
		}
		await getJson(fetcher, '/v1/example', new URLSearchParams({ page: '2' }));
		expect(fetcher).toHaveBeenLastCalledWith(
			'/api/v1/example?page=2',
			expect.objectContaining({ headers: { Accept: 'application/json' } })
		);
	});
	it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
		'%s network rejection is never resent',
		async (method) => {
			const fetcher = vi.fn().mockRejectedValue(new TypeError('offline'));
			const request =
				method === 'POST'
					? postJson(fetcher, '/v1/example', {})
					: method === 'PUT'
						? putJson(fetcher, '/v1/example', {})
						: method === 'PATCH'
							? patchJson(fetcher, '/v1/example', {})
							: deleteJson(fetcher, '/v1/example', new URLSearchParams());
			await expect(request).rejects.toThrow('offline');
			expect(fetcher).toHaveBeenCalledTimes(1);
		}
	);
	it.each(['GET', 'POST', 'PUT'] as const)('%s rejects missing and null data', async (method) => {
		for (const body of [{ isSuccess: true }, { isSuccess: true, data: null }]) {
			const fetcher = fetchResponse(body);
			const request =
				method === 'GET'
					? getJson(fetcher, '/v1/example')
					: method === 'POST'
						? postJson(fetcher, '/v1/example', {})
						: putJson(fetcher, '/v1/example', {});
			await expect(request).rejects.toMatchObject({ status: 200 });
		}
	});

	it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
		'%s sends existing CSRF and credentials once',
		async (method) => {
			setCsrfToken('test-csrf');
			const fetcher = fetchResponse(
				method === 'DELETE' ? { isSuccess: true } : { isSuccess: true, data: { saved: true } }
			);
			const query = new URLSearchParams({ expectedRevision: '7' });
			const result =
				method === 'DELETE'
					? await deleteJson(fetcher, '/v1/example/1', query)
					: method === 'PUT'
						? await putJson(fetcher, '/v1/example/1', { value: 10 })
						: method === 'PATCH'
							? await patchJson(fetcher, '/v1/example/1', { value: 10 })
							: await postJson(fetcher, '/v1/example/1', { value: 10 });
			expect(result).toEqual(method === 'DELETE' ? undefined : { saved: true });
			expect(fetcher).toHaveBeenCalledExactlyOnceWith(
				`/api/v1/example/1${method === 'DELETE' ? '?expectedRevision=7' : ''}`,
				{
					method,
					credentials: 'same-origin',
					headers: {
						Accept: 'application/json',
						'X-CSRF-Token': 'test-csrf',
						...(method === 'DELETE' ? {} : { 'Content-Type': 'application/json' })
					},
					body: method === 'DELETE' ? undefined : JSON.stringify({ value: 10 })
				}
			);
		}
	);

	it('does not attach CSRF to GET', async () => {
		setCsrfToken('test-csrf');
		const fetcher = fetchResponse({ isSuccess: true, data: [] });
		await getJson(fetcher, '/v1/example');
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/example',
			expect.objectContaining({ headers: { Accept: 'application/json' } })
		);
	});

	it.each([
		[200, { isSuccess: false, code: 'BDR004', data: { revision: 2 } }],
		[409, { isSuccess: true }],
		[201, { isSuccess: true }],
		[200, { isSuccess: 'true' }],
		[200, { isSuccess: true, data: null }],
		[200, { isSuccess: true, data: {} }],
		[200, null]
	])('DELETE rejects non-contract envelope (%s, %j)', async (status, body) => {
		const fetcher = fetchResponse(body, status as number);
		await expect(deleteJson(fetcher, '/v1/example/1', new URLSearchParams())).rejects.toMatchObject(
			{ status }
		);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it('rejects 204 without an envelope', async () => {
		const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
		await expect(deleteJson(fetcher, '/v1/example/1', new URLSearchParams())).rejects.toMatchObject(
			{ status: 204 }
		);
	});

	it.each([
		null,
		[],
		7,
		true,
		'bad envelope',
		{},
		{ isSuccess: 'true', data: {} },
		{ isSuccess: false, data: {}, message: {} }
	])('rejects malformed or failed data responses as ApiError', async (body) => {
		await expect(getJson(fetchResponse(body), '/v1/example')).rejects.toBeInstanceOf(ApiError);
		await expect(postJson(fetchResponse(body), '/v1/example', {})).rejects.toBeInstanceOf(ApiError);
		await expect(putJson(fetchResponse(body), '/v1/example', {})).rejects.toBeInstanceOf(ApiError);
		await expect(
			deleteJson(fetchResponse(body), '/v1/example', new URLSearchParams())
		).rejects.toBeInstanceOf(ApiError);
	});
});
