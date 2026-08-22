import { getJson, postJson } from '$lib/api/http-client';
import type {
	BidNoticePurchaseItemSection,
	PurchaseItemCollectionRequestAccepted
} from '../domain/bid-notice-purchase-item';
import {
	mapBidNoticePurchaseItemSection,
	mapPurchaseItemCollectionRequestAccepted,
	type BidNoticePurchaseItemSectionDto,
	type PurchaseItemCollectionRequestAcceptedDto
} from './bid-notice-purchase-item-mapper';
import { assertSelectedClassificationRows } from '../domain/bid-notice-classification-contract';
import { toBidNoticeIdNumber } from './bid-notice-id';

type Fetch = typeof fetch;

/** 선택 분류가 있으면 구매품목 query에 같은 identity를 전달하고, 없으면 전체 품목 page를 요청한다. */
export async function getBidNoticePurchaseItems(
	fetcher: Fetch,
	bidNoticeId: string,
	page: number,
	size = 50,
	bidClsfcNo: string | null = null
): Promise<BidNoticePurchaseItemSection> {
	const query = new URLSearchParams({ page: String(page), size: String(size) });
	if (bidClsfcNo) query.set('bidClsfcNo', bidClsfcNo);
	const dto = await getJson<BidNoticePurchaseItemSectionDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/purchase-items`,
		query
	);
	const section = mapBidNoticePurchaseItemSection(dto);
	assertSelectedClassificationRows(
		bidClsfcNo,
		section.items.map(({ bidClsfcNo: rowIdentity }) => rowIdentity),
		'구매품목'
	);
	return section;
}

export async function requestBidNoticePurchaseItemCollection(
	fetcher: Fetch,
	bidNoticeId: string,
	idempotencyKey: string
): Promise<PurchaseItemCollectionRequestAccepted> {
	const dto = await postJson<PurchaseItemCollectionRequestAcceptedDto>(
		fetcher,
		'/v1/admin/nara/purchase-item-collection-requests',
		{ idempotencyKey, bidNoticeId: toBidNoticeIdNumber(bidNoticeId) }
	);
	return mapPurchaseItemCollectionRequestAccepted(dto);
}
