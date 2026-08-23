import { getJson } from '$lib/api/http-client';
import type { BidNoticeRelatedSlice } from '../domain/bid-notice-related';
import { mapBidNoticeRelatedSlice } from './bid-notice-related-mapper';

type Fetch = typeof fetch;

/** Backend가 선별한 현재 공고 문맥의 관련 최근공고 첫 Slice를 그대로 요청한다. */
export async function getBidNoticeRelatedNotices(
	fetcher: Fetch,
	bidNoticeId: string,
	bidClsfcNo: string | null = null
): Promise<BidNoticeRelatedSlice> {
	const query = new URLSearchParams({ page: '0', size: '3' });
	if (bidClsfcNo !== null) query.set('bidClsfcNo', bidClsfcNo);
	const value = await getJson<unknown>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/related-notices`,
		query
	);
	return mapBidNoticeRelatedSlice(value);
}
