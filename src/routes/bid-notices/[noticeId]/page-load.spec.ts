import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoadError } from '$lib/api/load-error';
import { parseBidResultModalQuery } from '$lib/features/bid-notices/domain/bid-notice-classification';

const api = vi.hoisted(() => ({
	getBidNoticeAuditEvents: vi.fn(),
	getBidNoticeQualityIssues: vi.fn(),
	getBidNoticeSourceTraces: vi.fn(),
	getBidNoticeAttachments: vi.fn(),
	getBidNoticeBaseAmounts: vi.fn(),
	getBidNoticePurchaseItems: vi.fn(),
	getBidNoticeRelatedNotices: vi.fn(),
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
vi.mock('$lib/features/bid-notices/api/bid-notice-base-amount-api', () => ({
	getBidNoticeBaseAmounts: api.getBidNoticeBaseAmounts
}));
vi.mock('$lib/features/bid-notices/api/bid-notice-purchase-item-api', () => ({
	getBidNoticePurchaseItems: api.getBidNoticePurchaseItems
}));
vi.mock('$lib/features/bid-notices/api/bid-notice-related-api', () => ({
	getBidNoticeRelatedNotices: api.getBidNoticeRelatedNotices
}));
vi.mock('$lib/features/bid-notices/api/bid-notice-result-api', () => ({
	getBidNoticeResults: api.getBidNoticeResults,
	getBidResultParticipants: api.getBidResultParticipants
}));

import { load } from './+page';

interface DetailLoadResult {
	tab: string;
	baseAmounts: unknown;
	baseAmountsError: LoadError | null;
	relatedNotices: Promise<{
		section: unknown;
		error: LoadError | null;
	}> | null;
	purchaseItems: unknown;
	quality: unknown;
	qualityError: LoadError | null;
	sourceTraces: unknown;
	auditEvents: unknown;
}

describe('bid notice detail page loader', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		api.getBidNoticeBaseAmounts.mockResolvedValue({ items: [] });
		api.getBidNoticeRelatedNotices.mockResolvedValue({
			relationType: null,
			items: [],
			page: 0,
			size: 3,
			hasNext: false
		});
	});

	it.each(['CONSTRUCTION'] as const)(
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
		api.getBidNoticeBaseAmounts.mockResolvedValue({ items: [] });

		const result = await runLoad(
			'http://localhost/bid-notices/45?tab=purchase-items&purchaseItemPage=2',
			'GOODS'
		);

		expect(result.tab).toBe('purchase-items');
		expect(result.purchaseItems).toBe(items);
		expect(api.getBidNoticePurchaseItems).toHaveBeenCalledWith(
			expect.any(Function),
			'45',
			2,
			50,
			null
		);
	});

	it('applies the backend-selected classification to purchase items and base amounts for services', async () => {
		api.getBidNoticePurchaseItems.mockResolvedValue({ items: [] });
		api.getBidNoticeBaseAmounts.mockResolvedValue({ items: [] });

		await runLoad('http://localhost/bid-notices/88?tab=purchase-items&bidClsfcNo=2', 'SERVICE');

		expect(api.getBidNoticePurchaseItems).toHaveBeenCalledWith(
			expect.any(Function),
			'88',
			0,
			50,
			'2'
		);
		expect(api.getBidNoticeBaseAmounts).toHaveBeenCalledWith(expect.any(Function), '88', '2');
	});

	it('loads only base amounts on overview and never requests recommendations', async () => {
		const depends = vi.fn();

		const result = await runLoad(
			'http://localhost/bid-notices/88?tab=overview&bidClsfcNo=2',
			'GOODS',
			depends
		);

		expect(result.baseAmounts).toEqual({ items: [] });
		expect(api.getBidNoticeBaseAmounts).toHaveBeenCalledWith(expect.any(Function), '88', '2');
		expect(api.getBidNoticeRelatedNotices).not.toHaveBeenCalled();
		expect(depends).toHaveBeenCalledWith('app:bid-notice:base-amounts');
		expect(depends).not.toHaveBeenCalledWith('app:bid-notice:related-notices');
	});

	it('starts recommendations only on the recommendation tab without blocking page load', async () => {
		const related = deferred<{
			relationType: 'DETAILED_ITEM';
			items: Array<{ bidType: 'GOODS' }>;
			page: number;
			size: number;
			hasNext: boolean;
		}>();
		const depends = vi.fn();
		api.getBidNoticeRelatedNotices.mockReturnValue(related.promise);

		const result = await runLoad(
			'http://localhost/bid-notices/88?tab=recommendations&bidClsfcNo=2',
			'GOODS',
			depends
		);

		expect(result.tab).toBe('recommendations');
		expect(api.getBidNoticeBaseAmounts).not.toHaveBeenCalled();
		expect(api.getBidNoticeRelatedNotices).toHaveBeenCalledWith(expect.any(Function), '88', '2');
		expect(depends).toHaveBeenCalledWith('app:bid-notice:related-notices');

		let relatedSettled = false;
		void result.relatedNotices?.then(() => (relatedSettled = true));
		await Promise.resolve();
		expect(relatedSettled).toBe(false);

		related.resolve({
			relationType: 'DETAILED_ITEM',
			items: [{ bidType: 'GOODS' }],
			page: 0,
			size: 3,
			hasNext: false
		});
		await expect(result.relatedNotices).resolves.toMatchObject({
			section: { relationType: 'DETAILED_ITEM', items: [{ bidType: 'GOODS' }] },
			error: null
		});
	});

	it('isolates a related notice failure inside the recommendation tab', async () => {
		api.getBidNoticeRelatedNotices.mockRejectedValue(new Error('related unavailable'));

		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=recommendations',
			'CONSTRUCTION'
		);

		expect(api.getBidNoticeBaseAmounts).not.toHaveBeenCalled();
		await expect(result.relatedNotices).resolves.toMatchObject({
			section: null,
			error: { title: '관련 최근공고를 불러오지 못했습니다.' }
		});
	});

	it('keeps overview base amount failure independent without requesting recommendations', async () => {
		api.getBidNoticeBaseAmounts.mockRejectedValue(new Error('base unavailable'));

		const result = await runLoad('http://localhost/bid-notices/17?tab=overview', 'SERVICE');

		expect(result.baseAmounts).toBeNull();
		expect(result.baseAmountsError?.title).toBe('기초금액을 불러오지 못했습니다.');
		expect(api.getBidNoticeRelatedNotices).not.toHaveBeenCalled();
	});

	it('turns a target bid type mismatch into only a related section error', async () => {
		api.getBidNoticeRelatedNotices.mockResolvedValue({
			relationType: 'DETAILED_ITEM',
			items: [{ bidType: 'SERVICE' }],
			page: 0,
			size: 3,
			hasNext: false
		});

		const result = await runLoad('http://localhost/bid-notices/17?tab=recommendations', 'GOODS');

		expect(api.getBidNoticeBaseAmounts).not.toHaveBeenCalled();
		await expect(result.relatedNotices).resolves.toMatchObject({
			section: null,
			error: { title: '관련 최근공고를 불러오지 못했습니다.' }
		});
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
		expect(api.getBidNoticeRelatedNotices).not.toHaveBeenCalled();
	});

	it('does not send participant requests until a result is explicitly selected', async () => {
		api.getBidNoticeResults.mockResolvedValue({ classificationStates: [], results: [] });

		await runLoad('http://localhost/bid-notices/17?tab=bid-results', 'CONSTRUCTION');

		expect(api.getBidNoticeResults).toHaveBeenCalledWith(expect.any(Function), '17', null);
		expect(api.getBidResultParticipants).not.toHaveBeenCalled();
	});

	it('loads all result classifications for a modal and validates result ownership before participants', async () => {
		api.getBidNoticeResults.mockResolvedValue({
			classificationStates: [
				{ bidClsfcNo: '1', completeness: 'NOT_PUBLISHED' },
				{ bidClsfcNo: '2', completeness: 'RESULTS_AVAILABLE' }
			],
			results: [{ id: '902', bidClsfcNo: '2', rbidNo: '3' }]
		});
		api.getBidResultParticipants.mockResolvedValue({
			bidClsfcNo: '2',
			rbidNo: '3',
			items: []
		});

		await runLoad(
			'http://localhost/bid-notices/17?tab=bid-results&bidClsfcNo=2&bidResultId=902',
			'GOODS'
		);

		expect(api.getBidNoticeResults).toHaveBeenCalledWith(expect.any(Function), '17', null);
		expect(api.getBidResultParticipants).toHaveBeenCalledWith(
			expect.any(Function),
			'17',
			'902',
			0,
			50
		);
	});

	it('does not request participants when the result belongs to another classification', async () => {
		api.getBidNoticeResults.mockResolvedValue({
			classificationStates: [
				{ bidClsfcNo: '1', completeness: 'RESULTS_AVAILABLE' },
				{ bidClsfcNo: '2', completeness: 'NOT_PUBLISHED' }
			],
			results: [{ id: '901', bidClsfcNo: '1', rbidNo: '1' }]
		});

		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=bid-results&bidClsfcNo=2&bidResultId=901',
			'GOODS'
		);

		expect(api.getBidResultParticipants).not.toHaveBeenCalled();
		expect(
			(result as DetailLoadResult & { participantsError: LoadError }).participantsError.title
		).toBe('선택한 개찰결과를 확인할 수 없습니다.');
	});

	it('does not request participants when the result identity is not in the notice results', async () => {
		api.getBidNoticeResults.mockResolvedValue({
			classificationStates: [
				{ bidClsfcNo: '1', completeness: 'NOT_PUBLISHED' },
				{ bidClsfcNo: '2', completeness: 'RESULTS_AVAILABLE' }
			],
			results: [{ id: '901', bidClsfcNo: '2', rbidNo: '1' }]
		});

		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=bid-results&bidClsfcNo=2&bidResultId=999',
			'GOODS'
		);

		expect(api.getBidResultParticipants).not.toHaveBeenCalled();
		expect(
			(result as DetailLoadResult & { participantsError: LoadError }).participantsError.title
		).toBe('선택한 개찰결과를 확인할 수 없습니다.');
	});

	it('rejects a modal classification outside the queryless detail catalog before result APIs', async () => {
		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=bid-results&bidClsfcNo=9&bidResultId=999',
			'GOODS'
		);

		expect(api.getBidNoticeResults).not.toHaveBeenCalled();
		expect(api.getBidResultParticipants).not.toHaveBeenCalled();
		expect(
			(result as DetailLoadResult & { bidResultsError: LoadError }).bidResultsError.title
		).toBe('결과 분류를 확인할 수 없습니다.');
	});

	it('rejects an empty result identity before selecting a result API scope', async () => {
		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=bid-results&bidClsfcNo=1&bidResultId=',
			'GOODS'
		);

		expect(api.getBidNoticeResults).not.toHaveBeenCalled();
		expect(api.getBidResultParticipants).not.toHaveBeenCalled();
		expect(
			(result as DetailLoadResult & { bidResultsError: LoadError }).bidResultsError.title
		).toBe('개찰결과 주소를 확인할 수 없습니다.');
	});

	it('keeps all rounds returned for the selected classification', async () => {
		api.getBidNoticeResults.mockResolvedValue({
			classificationStates: [{ bidClsfcNo: '2', completeness: 'RESULTS_AVAILABLE' }],
			results: [
				{ id: '902', bidClsfcNo: '2', rbidNo: '3' },
				{ id: '899', bidClsfcNo: '2', rbidNo: '1' }
			]
		});

		const result = await runLoad(
			'http://localhost/bid-notices/17?tab=bid-results&bidClsfcNo=2',
			'GOODS'
		);

		expect(api.getBidNoticeResults).toHaveBeenCalledWith(expect.any(Function), '17', '2');
		expect(
			(result as DetailLoadResult & { bidResults: { results: unknown[] } }).bidResults.results
		).toHaveLength(2);
	});
});

async function runLoad(
	url: string,
	bidType: 'CONSTRUCTION' | 'SERVICE' | 'GOODS',
	depends = vi.fn()
) {
	const parsedUrl = new URL(url);
	const modalQuery = parseBidResultModalQuery(parsedUrl.searchParams);
	const requestedBidClsfcNo = modalQuery.modalOpen
		? null
		: parsedUrl.searchParams.get('bidClsfcNo');
	return (await load({
		fetch: vi.fn(),
		depends,
		params: { noticeId: new URL(url).pathname.split('/').at(-1) ?? '' },
		url: new URL(url),
		parent: async () => ({
			notice: {
				header: { bidType },
				classificationContext: {
					scope: bidType === 'CONSTRUCTION' ? 'NOTICE' : 'CLASSIFICATION',
					selectedBidClsfcNo: requestedBidClsfcNo,
					knownClassificationCount: bidType === 'CONSTRUCTION' ? 0 : 2,
					classifications:
						bidType === 'CONSTRUCTION' ? [] : [{ bidClsfcNo: '1' }, { bidClsfcNo: '2' }]
				}
			}
		})
	} as never)) as DetailLoadResult;
}

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((resolvePromise, rejectPromise) => {
		resolve = resolvePromise;
		reject = rejectPromise;
	});
	return { promise, resolve, reject };
}
