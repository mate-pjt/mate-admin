import type {
	BidNoticePurchaseItemSection,
	PurchaseItemCollectionRequestAccepted
} from '../domain/bid-notice-purchase-item';

type Identifier = string | number;

export interface BidNoticePurchaseItemSectionDto extends Omit<
	BidNoticePurchaseItemSection,
	'bidNoticeId' | 'items'
> {
	bidNoticeId: Identifier;
	items: Array<Omit<BidNoticePurchaseItemSection['items'][number], 'key'>>;
}

export interface PurchaseItemCollectionRequestAcceptedDto extends Omit<
	PurchaseItemCollectionRequestAccepted,
	'requestId' | 'collectionRunId' | 'collectionTargetId'
> {
	requestId: Identifier;
	collectionRunId: Identifier;
	collectionTargetId: Identifier;
}

export function mapBidNoticePurchaseItemSection(
	dto: BidNoticePurchaseItemSectionDto
): BidNoticePurchaseItemSection {
	return {
		...dto,
		bidNoticeId: String(dto.bidNoticeId),
		items: dto.items.map((item) => ({
			...item,
			key: `${item.bidClsfcNo}:${item.productSequenceNo}`
		}))
	};
}

export function mapPurchaseItemCollectionRequestAccepted(
	dto: PurchaseItemCollectionRequestAcceptedDto
): PurchaseItemCollectionRequestAccepted {
	return {
		...dto,
		requestId: String(dto.requestId),
		collectionRunId: String(dto.collectionRunId),
		collectionTargetId: String(dto.collectionTargetId)
	};
}
