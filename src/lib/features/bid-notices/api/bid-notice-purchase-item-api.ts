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
import { toBidNoticeIdNumber } from './bid-notice-id';

type Fetch = typeof fetch;

export async function getBidNoticePurchaseItems(
	fetcher: Fetch,
	bidNoticeId: string,
	page: number,
	size = 50
): Promise<BidNoticePurchaseItemSection> {
	const query = new URLSearchParams({ page: String(page), size: String(size) });
	const dto = await getJson<BidNoticePurchaseItemSectionDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/purchase-items`,
		query
	);
	return mapBidNoticePurchaseItemSection(dto);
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
