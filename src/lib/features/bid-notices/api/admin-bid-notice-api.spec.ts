import { describe, expect, it, vi } from 'vitest';
import { getAdminBidNotice } from './admin-bid-notice-api';

describe('administrator bid notice API', () => {
	it('requests the administrator detail path with the selected classification', async () => {
		const fetcher = vi.fn(
			async () =>
				new Response(
					JSON.stringify({
						isSuccess: false,
						data: null,
						code: 'C003',
						message: '요청한 데이터를 찾을 수 없습니다.'
					}),
					{ status: 404 }
				)
		) as unknown as typeof fetch;

		await expect(getAdminBidNotice(fetcher, 'source/45', '2')).rejects.toMatchObject({
			status: 404,
			code: 'C003'
		});
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/admin/bid-notices/source%2F45?bidClsfcNo=2',
			expect.objectContaining({ method: 'GET', credentials: 'same-origin' })
		);
	});
});
