import { getJson } from '$lib/api/http-client';
import type { BidNoticeDetail, BidNoticePage } from '../domain/bid-notice';
import { buildSupportedBidNoticeApiParams, type BidNoticeQuery } from '../domain/bid-notice-query';
import {
	mapBidNoticeDetail,
	mapBidNoticePage,
	type BidNoticeDetailDto,
	type BidNoticePageDto
} from './bid-notice-mapper';

type Fetch = typeof fetch;
const BID_NOTICES_PATH = '/v1/bid-notices';

export async function getBidNotices(fetcher: Fetch, query: BidNoticeQuery): Promise<BidNoticePage> {
	const dto = await getJson<BidNoticePageDto>(
		fetcher,
		BID_NOTICES_PATH,
		buildSupportedBidNoticeApiParams(query)
	);
	return mapBidNoticePage(dto);
}

export async function getBidNotice(fetcher: Fetch, id: string): Promise<BidNoticeDetail> {
	const dto = await getJson<BidNoticeDetailDto>(
		fetcher,
		`${BID_NOTICES_PATH}/${encodeURIComponent(id)}`
	);
	return mapBidNoticeDetail(dto);
}
