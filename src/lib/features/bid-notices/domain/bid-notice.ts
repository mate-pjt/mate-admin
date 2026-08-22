export type BidType = 'CONSTRUCTION' | 'SERVICE' | 'GOODS';
export type ContractMethod = 'GENERAL' | 'LIMITED' | 'NOMINATION' | 'PRIVATE';
export type BidNoticeStatus = 'NORMAL' | 'MODIFIED' | 'CANCELLED' | 'REBID';
export type EnrichmentStatus = 'UNKNOWN' | 'HAS_ROWS' | 'NO_ROWS' | 'FETCH_FAILED';
export type LowerBoundRateStatus = 'PROVIDED' | 'NOT_PROVIDED';
export type MetadataAvailability = 'PROVIDED' | 'NOT_PROVIDED' | 'NOT_APPLICABLE';
export type ValueAvailability =
	| 'PROVIDED'
	| 'NOT_EVALUATED'
	| 'SOURCE_NOT_PROVIDED'
	| 'NOT_APPLICABLE'
	| 'INCOMPLETE_INPUT'
	| 'INVALID_SOURCE';
export type SectionCollectionStatus =
	'NOT_REQUESTED' | 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'PARTIALLY_FAILED' | 'FAILED';
export type SectionCollectionReasonCode =
	| 'NO_COLLECTION_REQUEST'
	| 'WAITING_FOR_SOURCE'
	| 'WAITING_FOR_RETRY'
	| 'SOURCE_PROCESSING'
	| 'COLLECTION_COMPLETED'
	| 'CURRENT_RESULT_NOT_CONFIRMED'
	| 'ITEM_PROCESSING_PARTIALLY_FAILED'
	| 'EXTERNAL_COLLECTION_FAILED'
	| 'SOURCE_PROCESSING_FAILED'
	| 'UPSTREAM_SKIPPED'
	| 'COLLECTION_ABORTED';
export type SectionFreshness = 'NO_SUCCESS' | 'CURRENT' | 'STALE';
export interface SectionCollectionState {
	status: SectionCollectionStatus;
	reasonCode: SectionCollectionReasonCode;
	freshness: SectionFreshness;
	lastAttemptedAt: string | null;
	lastSuccessfulAt: string | null;
	sourceVersionAt: string | null;
}
export type BidResultCompleteness = 'NOT_EVALUATED' | 'NOT_PUBLISHED' | 'RESULTS_AVAILABLE';
export type OptionalBooleanFact =
	| { value: boolean; availability: 'PROVIDED' }
	| { value: null; availability: Exclude<MetadataAvailability, 'PROVIDED'> };
export type RegionalMandatoryJointContractStatus =
	'APPLICABLE' | 'REFER_TO_NOTICE' | 'NOT_PROVIDED' | 'NOT_APPLICABLE';
export type JointSupplyAgreementReceiptType =
	'ELECTRONIC' | 'MANUAL' | 'NOT_REQUIRED' | 'REFER_TO_NOTICE' | 'OTHER' | 'NOT_PROVIDED';
export type BaseAmountPublicationStatus = 'UNCHECKED' | 'PUBLISHED' | 'RECHECK_EXHAUSTED';
export type AValueAcquisitionStatus =
	| 'WAITING_BASE_AMOUNT'
	| 'APPLICABILITY_UNKNOWN'
	| 'NOT_APPLICABLE'
	| 'PUBLISHED'
	| 'RECONCILIATION_REQUIRED'
	| 'RECHECK_EXHAUSTED';
export type RegionMappingStatus =
	'MATCHED_EXACT' | 'MATCHED_BY_NORMALIZATION' | 'MATCHED_BY_ALIAS' | 'NEEDS_REVIEW' | 'UNMATCHED';
export type BidNoticeDataQualityStatus =
	'HEALTHY' | 'ACTION_REQUIRED' | 'INCOMPLETE' | 'COLLECTION_FAILED';
import type {
	AdminBidNoticeListManagementSummary,
	AdminBidNoticeListRow
} from './admin-bid-notice';

export interface ParticipationRegion {
	name: string;
	rawRegionName: string;
	mappingStatus: RegionMappingStatus;
}

export interface BidNoticeSummary {
	id: string;
	bidNtceNo: string;
	bidNtceOrd: string;
	noticeName: string;
	bidType: BidType;
	status: BidNoticeStatus;
	noticeAgencyName: string | null;
	demandAgencyName: string | null;
	bidBeginAt: string | null;
	bidCloseAt: string | null;
	openAt: string | null;
	budgetAmount: number | null;
	estimatedPrice: number | null;
	basePrice: number | null;
	baseAmountPublicationStatus: BaseAmountPublicationStatus;
	aValueAcquisitionStatus: AValueAcquisitionStatus;
	lowerBoundRate: number | null;
	lowerBoundRateStatus: LowerBoundRateStatus;
	participationRegionStatus: EnrichmentStatus;
	participationRegionDisplayName: string | null;
	participationRegions: ParticipationRegion[];
}

export interface AdminBidNoticeSummary {
	notice: BidNoticeSummary;
	row: AdminBidNoticeListRow;
	representativeIndustry: { code: string | null; name: string; mappedToMaster: boolean } | null;
	industryCount: number;
	management: AdminBidNoticeListManagementSummary;
}

export interface BidNoticePage<TItem = BidNoticeSummary> {
	items: TItem[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface BidNoticeHeader {
	noticeName: string;
	referenceNumber: string | null;
	bidType: BidType;
	status: BidNoticeStatus;
	noticeChangedAt: string | null;
	changeReason: string | null;
	noticeUrl: string | null;
}

export interface BidNoticeClassificationContext {
	scope: 'NOTICE' | 'CLASSIFICATION';
	selectedBidClsfcNo: string | null;
	knownClassificationCount: number;
	classifications: Array<{ bidClsfcNo: string }>;
}

export interface BidNoticeAmount {
	budgetAmount: number | null;
	estimatedPrice: number | null;
	vatAmount: number | null;
	projectAmount: number | null;
	projectAmountAvailability: ValueAvailability;
	priceDecisionMethod: string | null;
	basePrice: number | null;
	baseAmountPublicationStatus: BaseAmountPublicationStatus;
	baseAmountCollectionState: SectionCollectionState;
	aValueAcquisitionStatus: AValueAcquisitionStatus;
	aValueCollectionState: SectionCollectionState;
	lowerBoundRate: number | null;
	lowerBoundRateStatus: LowerBoundRateStatus;
	pureConstructionCost: number | null;
	pureConstructionCostAvailability: ValueAvailability;
}

export interface BidNoticeProcedure {
	bidMethod: string | null;
	contractMethod: ContractMethod | null;
	successfulBidMethod: string | null;
	successfulBidMethodStandard: string | null;
	internationalBid: OptionalBooleanFact;
	rebidAllowed: OptionalBooleanFact;
	bidSecurityCreditorName: string | null;
}

export interface BidNoticeEligibility {
	isLocalRestricted: boolean;
	isIndustryRestricted: boolean;
	isSiteExplanationRequired: boolean;
	isPqRequired: boolean;
	isDetailedBid: boolean;
	performanceCompetition: OptionalBooleanFact;
	manufacturingRestriction: OptionalBooleanFact;
	mutualMarketEntry: OptionalBooleanFact;
	industries: { name: string }[];
	licenseLimitStatus: EnrichmentStatus;
	participationRegionStatus: EnrichmentStatus;
	participationRegionDisplayName: string | null;
	participationRegions: ParticipationRegion[];
}

export type JointSupplyAgreementReceipt =
	| {
			agreementReceiptType: 'OTHER';
			agreementReceiptMethod: string;
	  }
	| {
			agreementReceiptType: Exclude<JointSupplyAgreementReceiptType, 'OTHER'>;
			agreementReceiptMethod: string | null;
	  };

export type JointSupplyAgreementDeadline =
	| {
			agreementDeadlineAt: string;
			agreementDeadlineAvailability: 'PROVIDED';
	  }
	| {
			agreementDeadlineAt: null;
			agreementDeadlineAvailability: Exclude<MetadataAvailability, 'PROVIDED'>;
	  };

export type BidNoticeJointSupply = {
	methodCode: string | null;
	methodName: string | null;
	regionalMandatoryStatus: RegionalMandatoryJointContractStatus;
} & JointSupplyAgreementReceipt &
	JointSupplyAgreementDeadline;

export interface BidNoticeDetail {
	id: string;
	sourceKey: { bidNtceNo: string; bidNtceOrd: string };
	header: BidNoticeHeader;
	amount: BidNoticeAmount;
	procedure: BidNoticeProcedure;
	agencies: {
		noticeAgencyName: string | null;
		noticeAgencyOfficerName: string | null;
		noticeAgencyOfficerPhone: string | null;
		noticeAgencyOfficerEmail: string | null;
		demandAgencyName: string | null;
		demandAgencyOfficerEmail: string | null;
		orderingRegionName: string | null;
	};
	eligibility: BidNoticeEligibility;
	jointSupply: BidNoticeJointSupply;
	schedule: {
		noticePublishedAt: string | null;
		bidQualificationRegistrationDeadlineAt: string | null;
		bidBeginAt: string | null;
		bidCloseAt: string | null;
		openAt: string | null;
	};
	classificationContext: BidNoticeClassificationContext;
}
