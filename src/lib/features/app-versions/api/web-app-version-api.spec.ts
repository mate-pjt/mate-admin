import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import { getWebAppVersion, updateWebAppVersion } from './web-app-version-api';

function respond(body: unknown, status = 200) {
	return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe('웹 버전 API', () => {
	it('공개 조회 경로에서 두 값을 읽고 정하지 않은 값은 null로 둔다', async () => {
		const fetcher = respond({
			isSuccess: true,
			data: { latestVersion: '1.2.0', minimumVersion: null }
		});

		await expect(getWebAppVersion(fetcher)).resolves.toEqual({
			latestVersion: '1.2.0',
			minimumVersion: null
		});
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/app-versions/web',
			expect.objectContaining({ method: 'GET' })
		);
	});

	it('관리자 경로로 두 값을 PUT 한 번 보내고 저장 결과를 돌려준다', async () => {
		const fetcher = respond({
			isSuccess: true,
			data: { latestVersion: '1.3.0', minimumVersion: '1.0.0' }
		});

		await expect(
			updateWebAppVersion(fetcher, { latestVersion: '1.3.0', minimumVersion: '1.0.0' })
		).resolves.toEqual({ latestVersion: '1.3.0', minimumVersion: '1.0.0' });
		expect(fetcher).toHaveBeenCalledTimes(1);
		const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
		expect(url).toBe('/api/v1/admin/app-versions/web');
		expect(init.method).toBe('PUT');
		expect(JSON.parse(init.body as string)).toEqual({
			latestVersion: '1.3.0',
			minimumVersion: '1.0.0'
		});
	});

	it('APV002 거절은 오류 코드를 그대로 전달하고 다시 보내지 않는다', async () => {
		const fetcher = respond(
			{
				isSuccess: false,
				code: 'APV002',
				message: '최소 지원 버전은 최신 버전보다 높을 수 없습니다.'
			},
			400
		);

		const error = await updateWebAppVersion(fetcher, {
			latestVersion: '1.0.0',
			minimumVersion: '2.0.0'
		}).catch((caught: unknown) => caught);
		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ status: 400, code: 'APV002' });
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it('값이 문자열·null이 아닌 응답은 저장된 값으로 쓰지 않는다', async () => {
		const fetcher = respond({
			isSuccess: true,
			data: { latestVersion: 120, minimumVersion: null }
		});

		await expect(getWebAppVersion(fetcher)).rejects.toMatchObject({
			code: 'INVALID_APP_VERSION_RESPONSE'
		});
	});

	it.each([{}, { latestVersion: '1.2.0' }])(
		'필드가 빠진 응답은 정하지 않음으로 보지 않고 거절한다: %j',
		async (data) => {
			const fetcher = respond({ isSuccess: true, data });

			await expect(getWebAppVersion(fetcher)).rejects.toMatchObject({
				code: 'INVALID_APP_VERSION_RESPONSE'
			});
		}
	);
});
