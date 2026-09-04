import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
	getAdminBidNotice: vi.fn(),
	getBidNoticeManagement: vi.fn()
}));

vi.mock('$lib/features/bid-notices/api/admin-bid-notice-api', () => ({
	getAdminBidNotice: api.getAdminBidNotice,
	getBidNoticeManagement: api.getBidNoticeManagement
}));

import { load } from './+layout';

describe('bid notice detail layout loader', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		api.getAdminBidNotice.mockResolvedValue({ id: '45' });
		api.getBidNoticeManagement.mockResolvedValue({ bidNoticeId: '45', userPublished: false });
	});

	it('uses the administrator detail request so an unpublished notice can still open', async () => {
		const fetcher = vi.fn() as unknown as typeof fetch;
		const depends = vi.fn();

		const result = await load({
			fetch: fetcher,
			params: { noticeId: '45' },
			url: new URL('http://localhost/bid-notices/45?bidClsfcNo=2'),
			depends
		} as never);

		expect(api.getAdminBidNotice).toHaveBeenCalledWith(fetcher, '45', '2');
		expect(api.getBidNoticeManagement).toHaveBeenCalledWith(fetcher, '45');
		expect(result).toMatchObject({
			notice: { id: '45' },
			management: { bidNoticeId: '45', userPublished: false },
			loadError: null
		});
	});
});
