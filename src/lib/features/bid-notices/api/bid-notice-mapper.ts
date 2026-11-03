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
	classificationContext: BidNoticeDetail['classificationContext'];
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

/** 상세 응답을 화면 model로 옮기면서 하위 공고 분류 catalog의 일관성을 함께 검증한다. */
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
		schedule: dto.schedule,
		classificationContext: mapClassificationContext(dto)
	};
}

/**
 * Backend가 돌려준 전체 분류 목록과 선택 identity가 서로 모순되면 첫 분류로 대신하지 않고
 * 상세 전체를 계약 오류로 처리해 잘못된 하위 공고가 화면에 표시되지 않게 한다.
 * 분류 번호 0은 유효한 원문으로 보존한다.
 */
function mapClassificationContext(
	dto: BidNoticeDetailDto
): BidNoticeDetail['classificationContext'] {
	const context = dto.classificationContext;
	const classifications = [...context.classifications].sort((left, right) =>
		compareCanonicalClassificationIdentity(left.bidClsfcNo, right.bidClsfcNo)
	);
	const identities = classifications.map(({ bidClsfcNo }) => bidClsfcNo);
	const canonical = identities.every((identity) => /^(?:0|[1-9][0-9]{0,49})$/.test(identity));
	const unique = new Set(identities).size === identities.length;
	const selectedIsKnown =
		context.selectedBidClsfcNo === null || identities.includes(context.selectedBidClsfcNo);
	const countIsValid =
		Number.isSafeInteger(context.knownClassificationCount) &&
		context.knownClassificationCount >= 0 &&
		context.knownClassificationCount === identities.length;
	const constructionContract =
		dto.header.bidType !== 'CONSTRUCTION' ||
		(context.scope === 'NOTICE' &&
			context.selectedBidClsfcNo === null &&
			context.knownClassificationCount === 0);
	const classifiedContract =
		dto.header.bidType === 'CONSTRUCTION' ||
		(context.scope === 'CLASSIFICATION' &&
			(context.knownClassificationCount > 0 || context.selectedBidClsfcNo === null));

	if (
		!canonical ||
		!unique ||
		!selectedIsKnown ||
		!countIsValid ||
		!constructionContract ||
		!classifiedContract
	) {
		throw new Error('공고 분류 identity 응답이 MAT-132 계약과 일치하지 않습니다.');
	}
	return { ...context, classifications };
}

/** canonical identity 원문을 숫자로 바꾸지 않고 자릿수와 사전순으로 비교한다. */
function compareCanonicalClassificationIdentity(left: string, right: string): number {
	if (left.length !== right.length) return left.length - right.length;
	return left < right ? -1 : left > right ? 1 : 0;
}
