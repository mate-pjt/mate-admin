import type {
	BaseAmountPublicationStatus,
	BidType,
	SectionCollectionState,
	ValueAvailability
} from './bid-notice';

export interface BidNoticeBaseAmountItem {
	bidClsfcNo: string | null;
	observedAt: string | null;
	availability: ValueAvailability;
	baseAmount: number | null;
	evaluationBaseAmount: number | null;
	pureConstructionCost: number | null;
	availableAmount: number | null;
	baseAmountOpenedAt: string | null;
	sourceInputAt: string | null;
	reservePriceRangeBeginRate: number | null;
	reservePriceRangeEndRate: number | null;
	difficultyCoefficient: number | null;
	otherGeneralExpenseBaseRate: number | null;
	generalManagementBaseRate: number | null;
	profitBaseRate: number | null;
	laborCostBaseRate: number | null;
	environmentConservationCost: number | null;
	subcontractPaymentGuaranteeFee: number | null;
	remark1: string | null;
	remark2: string | null;
}

export interface BidNoticeBaseAmountSection {
	bidNoticeId: string;
	businessType: BidType;
	scope: 'NOTICE' | 'CLASSIFICATION';
	requestedBidClsfcNo: string | null;
	publicationStatus: BaseAmountPublicationStatus;
	classificationCatalogAvailability: ValueAvailability;
	lastCompleteSnapshotAt: string | null;
	sectionCollectionState: SectionCollectionState;
	items: BidNoticeBaseAmountItem[];
}
