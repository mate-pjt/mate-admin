import { describe, expect, it, vi } from 'vitest';
import { getBidNoticeRelatedNotices } from './bid-notice-related-api';
import { mapBidNoticeRelatedSlice } from './bid-notice-related-mapper';

const CONTRACT_ERROR = '관련 최근공고 응답 형식을 확인할 수 없습니다.';

function relatedItem(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		bidNoticeId: 31,
		bidClsfcNo: '2',
		knownClassificationCount: 2,
		noticeName: '정보통신 장비 구매',
		bidType: 'GOODS',
		participationRegionDisplayName: '서울특별시',
		noticePublishedAt: '2026-08-23T10:00:00+09:00',
		projectAmount: 3_300_000,
		projectAmountAvailability: 'PROVIDED',
		...overrides
	};
}

function relatedSlice(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		relationType: 'DETAILED_ITEM',
		items: [relatedItem()],
		page: 0,
		size: 3,
		hasNext: false,
		...overrides
	};
}

function fetchResponse(data: unknown): typeof fetch {
	return vi.fn(
		async () => new Response(JSON.stringify({ isSuccess: true, data }), { status: 200 })
	) as unknown as typeof fetch;
}

describe('bid notice related notices API', () => {
	it('requests the fixed first Slice once and preserves Backend item order and nullable values', async () => {
		const fetcher = fetchResponse(
			relatedSlice({
				hasNext: true,
				items: [
					relatedItem({ bidNoticeId: 31, projectAmount: 9_900_000 }),
					relatedItem({
						bidNoticeId: '29',
						bidClsfcNo: '7',
						knownClassificationCount: 1,
						participationRegionDisplayName: null,
						noticePublishedAt: '2026-08-23T11:00:00',
						projectAmount: null,
						projectAmountAvailability: 'INCOMPLETE_INPUT'
					}),
					relatedItem({ bidNoticeId: 27, projectAmount: 13_200_000 })
				]
			})
		);

		const result = await getBidNoticeRelatedNotices(fetcher, 'source/17');

		expect(fetcher).toHaveBeenCalledTimes(1);
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/bid-notices/source%2F17/related-notices?page=0&size=3',
			{
				method: 'GET',
				credentials: 'same-origin',
				headers: { Accept: 'application/json' },
				body: undefined
			}
		);
		expect(result.items.map(({ bidNoticeId }) => bidNoticeId)).toEqual(['31', '29', '27']);
		expect(result.items.map(({ projectAmount }) => projectAmount)).toEqual([
			9_900_000,
			null,
			13_200_000
		]);
		expect(result.items[1]).toMatchObject({
			bidClsfcNo: '7',
			knownClassificationCount: 1,
			participationRegionDisplayName: null,
			noticePublishedAt: '2026-08-23T11:00:00',
			projectAmount: null,
			projectAmountAvailability: 'INCOMPLETE_INPUT'
		});
		expect(Object.keys(result.items[0] ?? {})).toEqual([
			'bidNoticeId',
			'bidClsfcNo',
			'knownClassificationCount',
			'noticeName',
			'bidType',
			'participationRegionDisplayName',
			'noticePublishedAt',
			'projectAmount',
			'projectAmountAvailability'
		]);
		expect(result.items[0]).not.toHaveProperty('score');
		expect(result.items[0]).not.toHaveProperty('percentage');
		expect(result.items[0]).not.toHaveProperty('weight');
	});

	it('adds the selected classification without changing fixed paging', async () => {
		const fetcher = fetchResponse(relatedSlice());

		await getBidNoticeRelatedNotices(fetcher, '17', '2');

		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/bid-notices/17/related-notices?page=0&size=3&bidClsfcNo=2',
			expect.any(Object)
		);
	});

	it('preserves classification zero in a related response', async () => {
		const fetcher = fetchResponse(relatedSlice({ items: [relatedItem({ bidClsfcNo: '0' })] }));

		const result = await getBidNoticeRelatedNotices(fetcher, '17', '0');

		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/bid-notices/17/related-notices?page=0&size=3&bidClsfcNo=0',
			expect.any(Object)
		);
		expect(result.items[0].bidClsfcNo).toBe('0');
	});

	it.each(['INDUSTRY', 'DETAILED_ITEM', 'ITEM_CLASSIFICATION'])(
		'accepts the supported %s relation without recalculating it',
		(relationType) => {
			const items =
				relationType === 'INDUSTRY'
					? [
							relatedItem({
								bidType: 'SERVICE',
								bidClsfcNo: null,
								knownClassificationCount: 2
							})
						]
					: [relatedItem(relationType === 'ITEM_CLASSIFICATION' ? { bidType: 'SERVICE' } : {})];
			expect(mapBidNoticeRelatedSlice(relatedSlice({ relationType, items })).relationType).toBe(
				relationType
			);
		}
	);

	it('accepts a null relation only as an empty Slice', () => {
		expect(mapBidNoticeRelatedSlice(relatedSlice({ relationType: null, items: [] }))).toMatchObject(
			{ relationType: null, items: [] }
		);
		expect(() => mapBidNoticeRelatedSlice(relatedSlice({ relationType: null }))).toThrow(
			CONTRACT_ERROR
		);
		expect(() => mapBidNoticeRelatedSlice(relatedSlice({ relationType: 'SIMILARITY' }))).toThrow(
			CONTRACT_ERROR
		);
		expect(() =>
			mapBidNoticeRelatedSlice(relatedSlice({ relationType: null, items: [], hasNext: true }))
		).toThrow(CONTRACT_ERROR);
	});

	it.each([
		['wrong page', { page: 1 }],
		['wrong size', { size: 2 }],
		['too many items', { items: [relatedItem(), relatedItem(), relatedItem(), relatedItem()] }],
		['non-boolean hasNext', { hasNext: 'false' }],
		['short page with hasNext', { hasNext: true }]
	])('rejects invalid Slice metadata: %s', (_label, overrides) => {
		expect(() => mapBidNoticeRelatedSlice(relatedSlice(overrides))).toThrow(CONTRACT_ERROR);
	});

	it.each([
		['unsafe notice ID', { bidNoticeId: Number.MAX_SAFE_INTEGER + 1 }],
		['non-canonical notice ID', { bidNoticeId: '031' }],
		['zero notice ID number', { bidNoticeId: 0 }],
		['zero notice ID string', { bidNoticeId: '0' }],
		['double zero classification', { bidClsfcNo: '00' }],
		['leading zero classification', { bidClsfcNo: '01' }],
		['negative classification', { bidClsfcNo: '-1' }],
		['non-digit classification', { bidClsfcNo: 'abc' }],
		['51-character classification', { bidClsfcNo: '1'.repeat(51) }],
		['non-canonical classification', { bidClsfcNo: '0002' }],
		['missing target classification', { bidClsfcNo: null }],
		['classification with zero count', { knownClassificationCount: 0 }],
		[
			'construction classification',
			{ bidType: 'CONSTRUCTION', bidClsfcNo: '1', knownClassificationCount: 1 }
		],
		['unsupported bid type', { bidType: 'SUPPLY' }],
		['wrong nullable date type', { noticePublishedAt: 20260823 }],
		['unparseable notice date', { noticePublishedAt: 'not-a-date' }],
		['negative project amount', { projectAmount: -1 }],
		['provided amount without value', { projectAmount: null }],
		['value without provided state', { projectAmountAvailability: 'INCOMPLETE_INPUT' }],
		['unsupported amount state', { projectAmountAvailability: 'MISSING' }]
	])('rejects an invalid related target: %s', (_label, overrides) => {
		expect(() =>
			mapBidNoticeRelatedSlice(relatedSlice({ items: [relatedItem(overrides)] }))
		).toThrow(CONTRACT_ERROR);
	});

	it('rejects duplicate target notice identities before keyed card rendering', () => {
		expect(() =>
			mapBidNoticeRelatedSlice(
				relatedSlice({
					items: [relatedItem({ bidNoticeId: 31 }), relatedItem({ bidNoticeId: '31' })]
				})
			)
		).toThrow(CONTRACT_ERROR);
	});

	it('keeps construction industry targets at notice scope', () => {
		const mapped = mapBidNoticeRelatedSlice(
			relatedSlice({
				relationType: 'INDUSTRY',
				items: [
					relatedItem({
						bidNoticeId: 41,
						bidType: 'CONSTRUCTION',
						bidClsfcNo: null,
						knownClassificationCount: 0
					})
				]
			})
		);

		expect(mapped.items).toMatchObject([
			{ bidType: 'CONSTRUCTION', bidClsfcNo: null, knownClassificationCount: 0 }
		]);
	});

	it('keeps service industry targets at parent scope without erasing their classification count', () => {
		const mapped = mapBidNoticeRelatedSlice(
			relatedSlice({
				relationType: 'INDUSTRY',
				items: [
					relatedItem({
						bidNoticeId: 42,
						bidType: 'SERVICE',
						bidClsfcNo: null,
						knownClassificationCount: 2
					})
				]
			})
		);

		expect(mapped.items).toMatchObject([
			{ bidType: 'SERVICE', bidClsfcNo: null, knownClassificationCount: 2 }
		]);
		expect(() =>
			mapBidNoticeRelatedSlice(
				relatedSlice({
					relationType: 'INDUSTRY',
					items: [relatedItem({ bidClsfcNo: '2', knownClassificationCount: 2 })]
				})
			)
		).toThrow(CONTRACT_ERROR);
	});

	it('rejects bid types outside the relation boundary and mixed bid types in one Slice', () => {
		expect(() =>
			mapBidNoticeRelatedSlice(
				relatedSlice({
					relationType: 'INDUSTRY',
					items: [relatedItem({ bidClsfcNo: null, knownClassificationCount: 2 })]
				})
			)
		).toThrow(CONTRACT_ERROR);
		expect(() =>
			mapBidNoticeRelatedSlice(
				relatedSlice({
					items: [relatedItem(), relatedItem({ bidNoticeId: 32, bidType: 'SERVICE' })]
				})
			)
		).toThrow(CONTRACT_ERROR);
	});
});
