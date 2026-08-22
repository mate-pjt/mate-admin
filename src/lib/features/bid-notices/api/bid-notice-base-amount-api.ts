import { getJson } from '$lib/api/http-client';
import type {
	BidNoticeBaseAmountItem,
	BidNoticeBaseAmountSection
} from '../domain/bid-notice-base-amount';
import {
	assertClassificationEcho,
	assertSelectedClassificationRows
} from '../domain/bid-notice-classification-contract';

type Fetch = typeof fetch;
type Identifier = string | number;

interface BidNoticeBaseAmountSectionDto extends Omit<
	BidNoticeBaseAmountSection,
	'bidNoticeId' | 'items'
> {
	bidNoticeId: Identifier;
	items: BidNoticeBaseAmountItem[];
}

/**
 * 선택 분류가 있으면 그 identity를 그대로 전달하고, 없으면 전체 분류 section을 요청한다.
 * 물품·용역 전체 화면에서 첫 금액을 임의 선택하지 않도록 query 생략과 선택을 구분한다.
 */
export async function getBidNoticeBaseAmounts(
	fetcher: Fetch,
	bidNoticeId: string,
	bidClsfcNo: string | null = null
): Promise<BidNoticeBaseAmountSection> {
	const query = bidClsfcNo ? new URLSearchParams({ bidClsfcNo }) : undefined;
	const dto = await getJson<BidNoticeBaseAmountSectionDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/base-amounts`,
		query
	);
	assertClassificationEcho(bidClsfcNo, dto.requestedBidClsfcNo, '기초금액');
	assertSelectedClassificationRows(
		bidClsfcNo,
		dto.items.map(({ bidClsfcNo: rowIdentity }) => rowIdentity),
		'기초금액'
	);
	return { ...dto, bidNoticeId: String(dto.bidNoticeId) };
}
