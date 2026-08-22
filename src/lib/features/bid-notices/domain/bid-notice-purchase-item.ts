import type {
	BidType,
	EnrichmentStatus,
	SectionCollectionState,
	ValueAvailability
} from './bid-notice';

export type PurchaseItemBusinessType = Extract<BidType, 'GOODS' | 'SERVICE'>;
export type PurchaseItemSectionStatus = EnrichmentStatus;
export type PurchaseItemCollectionRequestStatus = 'PENDING';
export type PurchaseItemSpecificationType =
	'INLINE_TEXT' | 'DOCUMENT_REFERENCE' | 'SOURCE_NOT_PROVIDED';

export interface BidNoticePurchaseItem {
	key: string;
	bidClsfcNo: string;
	productSequenceNo: number;
	itemClassificationNo: string | null;
	itemClassificationName: string | null;
	detailedItemNo: string | null;
	detailedItemName: string | null;
	specification: string | null;
	specificationType: PurchaseItemSpecificationType;
	quantity: number | null;
	unit: string | null;
	unitPrice: number | null;
	unitPriceAvailability: ValueAvailability;
	deliveryDeadline: string | null;
	deliveryDays: number | null;
	deliveryPlace: string | null;
	deliveryCondition: string | null;
}

export interface BidNoticePurchaseItemSection {
	bidNoticeId: string;
	businessType: PurchaseItemBusinessType;
	status: PurchaseItemSectionStatus;
	sectionCollectionState: SectionCollectionState;
	sourceVersionAt: string | null;
	lastSuccessfulCollectedAt: string | null;
	summary: {
		itemCount: number;
		totalQuantity: number | null;
		totalQuantityAvailability: ValueAvailability;
		totalAmount: number | null;
		totalAmountAvailability: ValueAvailability;
		minUnitPrice: number | null;
		maxUnitPrice: number | null;
		unitPriceRangeAvailability: ValueAvailability;
	};
	items: BidNoticePurchaseItem[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
}

export interface PurchaseItemCollectionRequestAccepted {
	requestId: string;
	manualExecutionId: string;
	status: PurchaseItemCollectionRequestStatus;
	collectionRunId: string;
	collectionTargetId: string;
	duplicate: boolean;
}

export function supportsPurchaseItems(bidType: BidType): bidType is PurchaseItemBusinessType {
	return bidType === 'GOODS' || bidType === 'SERVICE';
}
