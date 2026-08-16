import type {
	AValueAcquisitionStatus,
	BaseAmountPublicationStatus,
	BidNoticeDetail,
	BidNoticePage,
	BidNoticeStatus,
	BidNoticeSummary,
	BidType,
	EnrichmentStatus,
	LowerBoundRateStatus,
	ParticipationRegion
} from '../domain/bid-notice';

type Identifier = string | number;

export interface BidNoticeSummaryDto {
	id: Identifier;
	bidNtceNo: string;
	bidNtceOrd: string;
	noticeName: string;
	bidType: BidType;
	status: BidNoticeStatus;
	progressState: string;
	noticePublishedAt: string | null;
	bidQualificationRegistrationDeadlineAt: string | null;
	contractMethod: string | null;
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
	representativeIndustry: { code: string | null; name: string; mappedToMaster: boolean } | null;
	industryCount: number;
	resultSummary: unknown | null;
}

export interface BidNoticePageDto {
	items: BidNoticeSummaryDto[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
	hasNext: boolean;
}

export interface BidNoticeDetailDto {
	id: Identifier;
	sourceKey: { bidNtceNo: string; bidNtceOrd: string };
	header: {
		noticeName: string;
		referenceNumber: string | null;
		bidType: BidType;
		status: BidNoticeStatus;
		noticeChangedAt: string | null;
		changeReason: string | null;
		noticeUrl: string | null;
	};
	amount: BidNoticeDetail['amount'];
	procedure: BidNoticeDetail['procedure'];
	agencies: {
		noticeAgency: {
			name: string | null;
			officerName: string | null;
			officerPhone: string | null;
			officerEmail: string | null;
		};
		demandAgency: { name: string | null; officerEmail: string | null };
		orderingRegionName: string | null;
	};
	eligibility: Omit<BidNoticeDetail['eligibility'], 'industries'> & {
		industries: Array<{ code: string | null; name: string; mappedToMaster: boolean }>;
	};
	jointSupply: BidNoticeDetail['jointSupply'];
	schedule: BidNoticeDetail['schedule'];
	originalNotice: { available: boolean; noticeUrl: string | null };
}

export function mapBidNoticeSummary(dto: BidNoticeSummaryDto): BidNoticeSummary {
	return {
		id: String(dto.id),
		bidNtceNo: dto.bidNtceNo,
		bidNtceOrd: dto.bidNtceOrd,
		noticeName: dto.noticeName,
		bidType: dto.bidType,
		status: dto.status,
		noticeAgencyName: dto.noticeAgencyName,
		demandAgencyName: dto.demandAgencyName,
		bidBeginAt: dto.bidBeginAt,
		bidCloseAt: dto.bidCloseAt,
		openAt: dto.openAt,
		budgetAmount: dto.budgetAmount,
		estimatedPrice: dto.estimatedPrice,
		basePrice: dto.basePrice,
		baseAmountPublicationStatus: dto.baseAmountPublicationStatus,
		aValueAcquisitionStatus: dto.aValueAcquisitionStatus,
		lowerBoundRate: dto.lowerBoundRate,
		lowerBoundRateStatus: dto.lowerBoundRateStatus,
		participationRegionStatus: dto.participationRegionStatus,
		participationRegionDisplayName: dto.participationRegionDisplayName,
		participationRegions: dto.participationRegions
	};
}

export function mapBidNoticePage(dto: BidNoticePageDto): BidNoticePage {
	return { ...dto, items: dto.items.map(mapBidNoticeSummary) };
}

export function mapBidNoticeDetail(dto: BidNoticeDetailDto): BidNoticeDetail {
	return {
		id: String(dto.id),
		sourceKey: dto.sourceKey,
		header: {
			...dto.header,
			noticeUrl: dto.originalNotice.noticeUrl ?? dto.header.noticeUrl
		},
		amount: dto.amount,
		procedure: dto.procedure,
		agencies: {
			noticeAgencyName: dto.agencies.noticeAgency.name,
			noticeAgencyOfficerName: dto.agencies.noticeAgency.officerName,
			noticeAgencyOfficerPhone: dto.agencies.noticeAgency.officerPhone,
			noticeAgencyOfficerEmail: dto.agencies.noticeAgency.officerEmail,
			demandAgencyName: dto.agencies.demandAgency.name,
			demandAgencyOfficerEmail: dto.agencies.demandAgency.officerEmail,
			orderingRegionName: dto.agencies.orderingRegionName
		},
		eligibility: {
			...dto.eligibility,
			industries: dto.eligibility.industries.map(({ name }) => ({ name }))
		},
		jointSupply: dto.jointSupply,
		schedule: dto.schedule
	};
}
