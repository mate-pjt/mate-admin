import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import type { LoadError } from '$lib/api/load-error';
import type { BidNoticeRelatedItem, BidNoticeRelatedSlice } from '../domain/bid-notice-related';
import BidNoticeRelatedNotices from './BidNoticeRelatedNotices.svelte';
import {
	relatedNoticeEstimatedPriceLabel,
	relatedNoticeHref,
	relatedNoticeSectionTitle,
	relatedNoticeTextLabel
} from './BidNoticeRelatedNotices.navigation';
import {
	isCurrentBidNoticeRelatedRetry,
	type BidNoticeRelatedRetryIdentity
} from './BidNoticeRelatedNotices.retry';

function relatedItem(overrides: Partial<BidNoticeRelatedItem> = {}): BidNoticeRelatedItem {
	return {
		bidNoticeId: '31',
		bidClsfcNo: '2',
		knownClassificationCount: 2,
		noticeName: '정보통신 장비 구매',
		bidType: 'GOODS',
		orderingRegionName: '서울특별시',
		noticePublishedAt: '2026-08-23T10:00:00+09:00',
		estimatedPrice: 3_000_000,
		...overrides
	};
}

describe('BidNoticeRelatedNotices helpers', () => {
	it('uses the Backend relation only to choose the approved section title', () => {
		expect(relatedNoticeSectionTitle('INDUSTRY')).toBe('같은 업종 최근공고');
		expect(relatedNoticeSectionTitle('DETAILED_ITEM')).toBe('같은 품목 최근공고');
		expect(relatedNoticeSectionTitle('ITEM_CLASSIFICATION')).toBe('같은 품목 최근공고');
	});

	it('builds an item target with its classification and validated list return location', () => {
		const href = relatedNoticeHref(relatedItem(), '/bid-notices?bidType=GOODS&page=2');
		const target = new URL(href, 'http://localhost');

		expect(target.pathname).toBe('/bid-notices/31');
		expect(target.searchParams.get('bidClsfcNo')).toBe('2');
		expect(target.searchParams.get('returnTo')).toBe('/bid-notices?bidType=GOODS&page=2');
		expect([...target.searchParams.keys()]).toEqual(['bidClsfcNo', 'returnTo']);
	});

	it('builds an industry target at parent scope without copying current detail state', () => {
		const href = relatedNoticeHref(
			relatedItem({
				bidNoticeId: '41',
				bidClsfcNo: null,
				knownClassificationCount: 3,
				bidType: 'SERVICE'
			}),
			'/bid-notices'
		);
		const target = new URL(href, 'http://localhost');

		expect(target.pathname).toBe('/bid-notices/41');
		expect(target.searchParams.get('bidClsfcNo')).toBeNull();
		expect(target.searchParams.get('returnTo')).toBe('/bid-notices');
		expect(target.searchParams.has('tab')).toBe(false);
	});

	it('labels only nullable card facts as missing and keeps zero estimated price', () => {
		expect(relatedNoticeTextLabel(null)).toBe('미제공');
		expect(relatedNoticeTextLabel('부산광역시')).toBe('부산광역시');
		expect(relatedNoticeEstimatedPriceLabel(null)).toBe('미제공');
		expect(relatedNoticeEstimatedPriceLabel(0)).toBe('0원');
		expect(relatedNoticeEstimatedPriceLabel(12_345_000)).toBe('12,345,000원');
	});
});

describe('BidNoticeRelatedNotices retry currentness', () => {
	const originalLoadOperation = Promise.resolve({ section: null, error: null });
	const retry: BidNoticeRelatedRetryIdentity = {
		contextKey: '17:2',
		requestVersion: 1,
		originalLoadOperation
	};

	it('accepts a retry only while its context, version, and original load operation are current', () => {
		expect(
			isCurrentBidNoticeRelatedRetry(retry, {
				contextKey: '17:2',
				requestVersion: 1,
				originalLoadOperation
			})
		).toBe(true);
	});

	it('rejects an overlapping retry after a newer request version starts', () => {
		expect(
			isCurrentBidNoticeRelatedRetry(retry, {
				contextKey: '17:2',
				requestVersion: 2,
				originalLoadOperation
			})
		).toBe(false);
	});

	it.each(['18:2', '17:3'])(
		'rejects a retry after the route or classification context changes to %s',
		(contextKey) => {
			expect(
				isCurrentBidNoticeRelatedRetry(retry, {
					contextKey,
					requestVersion: 1,
					originalLoadOperation
				})
			).toBe(false);
		}
	);

	it('rejects a retry after the page replaces the original load operation', () => {
		expect(
			isCurrentBidNoticeRelatedRetry(retry, {
				contextKey: '17:2',
				requestVersion: 1,
				originalLoadOperation: Promise.resolve({ section: null, error: null })
			})
		).toBe(false);
	});
});

describe('BidNoticeRelatedNotices SSR semantics', () => {
	type ComponentProps = {
		section: BidNoticeRelatedSlice | null;
		loadError: LoadError | null;
		loading: boolean;
		listHref: string;
		onretry: () => void | Promise<void>;
	};
	const renderSection = (props: Partial<ComponentProps> = {}): string =>
		render(BidNoticeRelatedNotices, {
			props: {
				section: null,
				loadError: null,
				loading: false,
				listHref: '/bid-notices',
				onretry: vi.fn(),
				...props
			}
		}).body;

	it('announces the deferred loading section as busy', () => {
		const body = renderSection({ loading: true });

		expect(body).toContain('aria-labelledby="related-notices-loading-title"');
		expect(body).toContain('aria-busy="true"');
		expect(body).toContain('aria-live="polite"');
	});

	it('keeps an isolated error and retry button inside the related section state', () => {
		const body = renderSection({
			loadError: {
				status: 503,
				title: '관련 최근공고를 불러오지 못했습니다.',
				description: '잠시 후 다시 시도해 주세요.'
			}
		});

		expect(body).toContain('관련 최근공고를 불러오지 못했습니다.');
		expect(body).toMatch(/<button type="button"[^>]*>다시 시도<\/button>/);
		expect(body).not.toContain('related-card');
	});

	it('renders no section shell or heading for an empty related Slice', () => {
		const body = renderSection({
			section: { relationType: null, items: [], page: 0, size: 3, hasNext: false }
		});

		expect(body).not.toContain('<section');
		expect(body).not.toContain('<h2');
		expect(body).not.toContain('related-card');
	});

	it('renders ready cards as a labelled list of full-card internal links', () => {
		const body = renderSection({
			section: {
				relationType: 'DETAILED_ITEM',
				items: [relatedItem(), relatedItem({ bidNoticeId: '32', bidClsfcNo: '7' })],
				page: 0,
				size: 3,
				hasNext: false
			},
			listHref: '/bid-notices?bidType=GOODS'
		});

		expect(body).toContain('<section class="related-notices');
		expect(body).toContain('aria-labelledby="related-notices-title"');
		expect(body).toMatch(/<h2 id="related-notices-title"[^>]*>같은 품목 최근공고<\/h2>/);
		expect(body.match(/<li>/g)).toHaveLength(2);
		expect(body).toContain(
			'href="/bid-notices/31?bidClsfcNo=2&amp;returnTo=%2Fbid-notices%3FbidType%3DGOODS"'
		);
		expect(body).toContain('<dl');
		expect(body).toMatch(/<dt[^>]*>추정가격<\/dt>/);
	});
});
