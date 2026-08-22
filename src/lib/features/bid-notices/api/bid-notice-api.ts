import { getJson } from '$lib/api/http-client';
import type { BidNoticeDetail, BidNoticePage } from '../domain/bid-notice';
import { assertClassificationEcho } from '../domain/bid-notice-classification-contract';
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

/** 선택 분류가 있을 때만 query를 전달하며, query 없는 물품·용역은 Backend의 전체 공고 문맥을 유지한다. */
export async function getBidNotice(
	fetcher: Fetch,
	id: string,
	bidClsfcNo: string | null = null
): Promise<BidNoticeDetail> {
	const query = bidClsfcNo ? new URLSearchParams({ bidClsfcNo }) : undefined;
	const dto = await getJson<BidNoticeDetailDto>(
		fetcher,
		`${BID_NOTICES_PATH}/${encodeURIComponent(id)}`,
		query
	);
	const detail = mapBidNoticeDetail(dto);
	assertClassificationEcho(
		bidClsfcNo,
		detail.classificationContext.selectedBidClsfcNo,
		'공고 상세'
	);
	return detail;
}
