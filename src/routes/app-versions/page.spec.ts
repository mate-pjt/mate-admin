import { describe, expect, it, vi } from 'vitest';
import { load } from './+page';

describe('웹 버전 화면 진입', () => {
	it.each([null, { permissions: [] }])(
		'조회 권한이 없으면 서버를 부르지 않는다: %j',
		async (adminSession) => {
			const fetch = vi.fn();
			const result = await load({ parent: async () => ({ adminSession }), fetch } as never);
			expect(result).toEqual({ allowed: false, version: null, failure: null });
			expect(fetch).not.toHaveBeenCalled();
		}
	);

	it.each([
		[403, '볼 권한'],
		[404, '불러오지 못했습니다'],
		[500, '불러오지 못했습니다']
	])('조회가 %s로 실패하면 값 없이 안내 문장을 넘긴다', async (status, phrase) => {
		const fetch = vi.fn(async () => new Response(JSON.stringify({ isSuccess: false }), { status }));
		const result = await load({
			parent: async () => ({ adminSession: { permissions: ['OPERATION_POLICY_READ'] } }),
			fetch
		} as never);
		expect(result).toMatchObject({ allowed: true, version: null });
		expect((result as { failure: string }).failure).toContain(phrase);
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it('조회에 성공하면 현재 값을 넘긴다', async () => {
		const fetch = vi.fn(
			async () =>
				new Response(
					JSON.stringify({
						isSuccess: true,
						data: { latestVersion: '1.2.0', minimumVersion: null }
					}),
					{ status: 200 }
				)
		);
		const result = await load({
			parent: async () => ({ adminSession: { permissions: ['OPERATION_POLICY_READ'] } }),
			fetch
		} as never);
		expect(result).toEqual({
			allowed: true,
			version: { latestVersion: '1.2.0', minimumVersion: null },
			failure: null
		});
	});
});
