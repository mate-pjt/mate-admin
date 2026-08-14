export type BidType = 'CONSTRUCTION' | 'SERVICE' | 'GOODS';
export type ContractMethod = 'GENERAL' | 'LIMITED' | 'NOMINATION' | 'PRIVATE';
export type BidNoticeStatus = 'NORMAL' | 'MODIFIED' | 'CANCELLED' | 'REBID';
export type EnrichmentStatus = 'UNKNOWN' | 'HAS_ROWS' | 'NO_ROWS' | 'FETCH_FAILED';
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
import type { BidNoticeManagementSummary } from './admin-bid-notice';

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
	participationRegionStatus: EnrichmentStatus;
	participationRegionDisplayName: string | null;
	participationRegions: ParticipationRegion[];
}

export interface AdminBidNoticeSummary {
	notice: BidNoticeSummary;
	industryDisplayName: string | null;
	regionDisplayName: string | null;
	management: BidNoticeManagementSummary;
}

export interface BidNoticePage<TItem = BidNoticeSummary> {
	items: TItem[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface BidNoticeDetail {
	id: string;
	sourceKey: { bidNtceNo: string; bidNtceOrd: string };
	header: {
		noticeName: string;
		bidType: BidType;
		status: BidNoticeStatus;
		noticeChangedAt: string | null;
		changeReason: string | null;
		noticeUrl: string | null;
	};
	amount: {
		budgetAmount: number | null;
		estimatedPrice: number | null;
		basePrice: number | null;
		baseAmountPublicationStatus: BaseAmountPublicationStatus;
		aValueAcquisitionStatus: AValueAcquisitionStatus;
		lowerBoundRate: number | null;
		pureConstructionCost: number | null;
	};
	agencies: {
		noticeAgencyName: string | null;
		noticeAgencyOfficerName: string | null;
		noticeAgencyOfficerPhone: string | null;
		noticeAgencyOfficerEmail: string | null;
		demandAgencyName: string | null;
		demandAgencyOfficerEmail: string | null;
		orderingRegionName: string | null;
	};
	eligibility: {
		isLocalRestricted: boolean;
		isIndustryRestricted: boolean;
		isSiteExplanationRequired: boolean;
		isJointVentureMandatory: boolean;
		isPqRequired: boolean;
		isPerformanceRecordRequired: boolean;
		isCrossMarketAllowed: boolean;
		isDetailedBid: boolean;
		bidMethod: string | null;
		contractMethod: ContractMethod | null;
		successfulBidMethod: string | null;
		jointVentureMethod: string | null;
		industries: { name: string }[];
		licenseLimitStatus: EnrichmentStatus;
		participationRegionStatus: EnrichmentStatus;
		participationRegionDisplayName: string | null;
		participationRegions: ParticipationRegion[];
	};
	schedule: {
		noticePublishedAt: string | null;
		bidQualificationRegistrationDeadlineAt: string | null;
		bidBeginAt: string | null;
		bidCloseAt: string | null;
		openAt: string | null;
	};
}
