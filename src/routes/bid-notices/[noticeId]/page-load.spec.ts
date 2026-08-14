import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoadError } from '$lib/api/load-error';

const api = vi.hoisted(() => ({
	getBidNoticeAuditEvents: vi.fn(),
	getBidNoticeQualityIssues: vi.fn(),
	getBidNoticeSourceTraces: vi.fn(),
	getBidNoticeAttachments: vi.fn(),
	getBidNoticePurchaseItems: vi.fn(),
	getBidNoticeResults: vi.fn(),
	getBidResultParticipants: vi.fn()
}));

vi.mock('$lib/features/bid-notices/api/admin-bid-notice-api', () => ({
	getBidNoticeAuditEvents: api.getBidNoticeAuditEvents,
	getBidNoticeQualityIssues: api.getBidNoticeQualityIssues,
	getBidNoticeSourceTraces: api.getBidNoticeSourceTraces
}));
vi.mock('$lib/features/bid-notices/api/bid-notice-attachment-api', () => ({
	getBidNoticeAttachments: api.getBidNoticeAttachments
}));
vi.mock('$lib/features/bid-notices/api/bid-notice-purchase-item-api', () => ({
	getBidNoticePurchaseItems: api.getBidNoticePurchaseItems
}));
vi.mock('$lib/features/bid-notices/api/bid-notice-result-api', () => ({
	getBidNoticeResults: api.getBidNoticeResults,
	getBidResultParticipants: api.getBidResultParticipants
}));

import { load } from './+page';

interface DetailLoadResult {
	tab: string;
	purchaseItems: unknown;
	quality: unknown;
	qualityError: LoadError | null;
	sourceTraces: unknown;
	auditEvents: unknown;
}

describe('bid notice detail page loader', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it.each(['CONSTRUCTION', 'SERVICE'] as const)(
		'does not request purchase items for %s notices even when the tab URL is entered directly',
		async (bidType) => {
			const result = await runLoad(`http://localhost/bid-notices/17?tab=purchase-items`, bidType);

			expect(result.tab).toBe('overview');
			expect(api.getBidNoticePurchaseItems).not.toHaveBeenCalled();
		}
	);

	it('requests purchase items only for a GOODS notice', async () => {
		const items = { items: [], page: 0, size: 50, totalElements: 0, totalPages: 0, hasNext: false };
		api.getBidNoticePurchaseItems.mockResolvedValue(items);

		const result = await runLoad(
			'http://localhost/bid-notices/45?tab=purchase-items&purchaseItemPage=2',
			'GOODS'
		);

		expect(result.tab).toBe('purchase-items');
		expect(result.purchaseItems).toBe(items);
		expect(api.getBidNoticePurchaseItems).toHaveBeenCalledWith(expect.any(Function), '45', 2, 50);
	});

	it('keeps successful operations sections when one independent request fails', async () => {
		const traces = {
			items: [],
			page: 1,
			size: 20,
			totalElements: 0,
			totalPages: 0,
			hasNext: false
		};
		const audits = {
			items: [],
			page: 2,
			size: 20,
			totalElements: 0,
			totalPages: 0,
			hasNext: false
		};
		api.getBidNoticeQualityIssues.mockRejectedValue(new Error('quality unavailable'));
		api.getBidNoticeSourceTraces.mockResolvedValue(traces);
		api.getBidNoticeAuditEvents.mockResolvedValue(audits);

		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=operations&sourceTracePage=1&auditEventPage=2',
			'CONSTRUCTION'
		);

		expect(result.quality).toBeNull();
		expect(result.qualityError?.title).toBe('품질 이슈를 불러오지 못했습니다.');
		expect(result.sourceTraces).toBe(traces);
		expect(result.auditEvents).toBe(audits);
	});

	it('does not send participant requests until a result is explicitly selected', async () => {
		api.getBidNoticeResults.mockResolvedValue({ results: [] });

		await runLoad('http://localhost/bid-notices/17?tab=bid-results', 'CONSTRUCTION');

		expect(api.getBidNoticeResults).toHaveBeenCalledOnce();
		expect(api.getBidResultParticipants).not.toHaveBeenCalled();
	});
});

async function runLoad(url: string, bidType: 'CONSTRUCTION' | 'SERVICE' | 'GOODS') {
	return (await load({
		fetch: vi.fn(),
		params: { noticeId: new URL(url).pathname.split('/').at(-1) ?? '' },
		url: new URL(url),
		parent: async () => ({ notice: { header: { bidType } } })
	} as never)) as DetailLoadResult;
}
