import type {
	AValueAcquisitionStatus,
	BaseAmountPublicationStatus,
	BidNoticeStatus,
	BidType,
	EnrichmentStatus,
	RegionMappingStatus
} from './bid-notice';
import {
	aValueStatusLabel,
	amountPresenceLabel,
	amountTypeLabel,
	baseAmountStatusLabel,
	bidNoticeDateTypeLabel,
	bidNoticeScheduleStatusLabel,
	bidNoticeSortLabel,
	bidNoticeStatusLabel,
	bidTypeLabel,
	contractMethodLabel,
	dataQualityFlagLabel,
	eligibilityFlagLabel,
	participationRegionStatusLabel,
	quickFilterLabel,
	regionMappingStatusLabel
} from './bid-notice-labels';

export type BidNoticeDateType = 'NOTICE_PUBLISHED' | 'BID_BEGIN' | 'BID_CLOSE' | 'OPEN';
export type BidNoticeScheduleStatus = 'UPCOMING' | 'OPEN' | 'CLOSED' | 'OPENED';
export type ContractMethod = 'GENERAL' | 'LIMITED' | 'NOMINATION' | 'PRIVATE';
export type BooleanFilter = 'TRUE' | 'FALSE';
export type AmountType = 'BUDGET' | 'ESTIMATED_PRICE' | 'BASE_PRICE';
export type AmountPresence = 'HAS_VALUE' | 'MISSING';
export type BidNoticeSort = 'BID_CLOSE_ASC' | 'BID_CLOSE_DESC' | 'UPDATED_DESC' | 'AMOUNT_DESC';
export type EligibilityFlag =
	| 'LOCAL_RESTRICTED'
	| 'JOINT_VENTURE_MANDATORY'
	| 'PQ_REQUIRED'
	| 'PERFORMANCE_RECORD_REQUIRED'
	| 'SITE_EXPLANATION_REQUIRED'
	| 'CROSS_MARKET_ALLOWED'
	| 'DETAILED_BID';
export type DataQualityFlag =
	| 'MISSING_SCHEDULE'
	| 'MISSING_AMOUNT'
	| 'PUBLISHED_BASE_PRICE_MISSING'
	| 'LOCAL_RESTRICTED_WITHOUT_REGION'
	| 'INDUSTRY_RESTRICTED_WITHOUT_INDUSTRY'
	| 'ORIGINAL_NOTICE_MISSING';
export type QuickFilter =
	| 'ACTION_REQUIRED'
	| 'ENRICHMENT_INCOMPLETE'
	| 'COLLECTION_FAILED'
	| 'A_VALUE_REVIEW'
	| 'BASE_AMOUNT_MISSING'
	| 'REGION_REVIEW'
	| 'INDUSTRY_MISSING'
	| 'DATA_ANOMALY'
	| 'CLOSING_TODAY'
	| 'CHANGED_OR_CANCELLED';

export interface BidNoticeQuery {
	keyword?: string;
	bidType?: BidType;
	statuses: BidNoticeStatus[];
	scheduleStatus?: BidNoticeScheduleStatus;
	dateType: BidNoticeDateType;
	from?: string;
	to?: string;
	industryKeyword?: string;
	participationRegionKeyword?: string;
	eligibilityFlags: EligibilityFlag[];
	contractMethods: ContractMethod[];
	amountType: AmountType;
	minAmount?: number;
	maxAmount?: number;
	amountPresence?: AmountPresence;
	lowerBoundRateMin?: number;
	lowerBoundRateMax?: number;
	baseAmountStatuses: BaseAmountPublicationStatus[];
	aValueStatuses: AValueAcquisitionStatus[];
	participationRegionStatuses: EnrichmentStatus[];
	regionMappingStatuses: RegionMappingStatus[];
	dataQualityFlags: DataQualityFlag[];
	quickFilters: QuickFilter[];
	sort: BidNoticeSort;
	size: number;
	page: number;
}

export interface BidNoticeFilterChip {
	key: string;
	label: string;
	pending: boolean;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BID_TYPES = ['CONSTRUCTION', 'SERVICE', 'GOODS'] as const;
const STATUSES = ['NORMAL', 'MODIFIED', 'CANCELLED', 'REBID'] as const;
const SCHEDULE_STATUSES = ['UPCOMING', 'OPEN', 'CLOSED', 'OPENED'] as const;
const DATE_TYPES = ['NOTICE_PUBLISHED', 'BID_BEGIN', 'BID_CLOSE', 'OPEN'] as const;
const CONTRACT_METHODS = ['GENERAL', 'LIMITED', 'NOMINATION', 'PRIVATE'] as const;
const AMOUNT_TYPES = ['BUDGET', 'ESTIMATED_PRICE', 'BASE_PRICE'] as const;
const AMOUNT_PRESENCES = ['HAS_VALUE', 'MISSING'] as const;
const SORTS = ['BID_CLOSE_ASC', 'BID_CLOSE_DESC', 'UPDATED_DESC', 'AMOUNT_DESC'] as const;
const ELIGIBILITY_FLAGS = [
	'LOCAL_RESTRICTED',
	'JOINT_VENTURE_MANDATORY',
	'PQ_REQUIRED',
	'PERFORMANCE_RECORD_REQUIRED',
	'SITE_EXPLANATION_REQUIRED',
	'CROSS_MARKET_ALLOWED',
	'DETAILED_BID'
] as const;
const BASE_AMOUNT_STATUSES = ['UNCHECKED', 'PUBLISHED', 'RECHECK_EXHAUSTED'] as const;
const A_VALUE_STATUSES = [
	'WAITING_BASE_AMOUNT',
	'APPLICABILITY_UNKNOWN',
	'NOT_APPLICABLE',
	'PUBLISHED',
	'RECONCILIATION_REQUIRED',
	'RECHECK_EXHAUSTED'
] as const;
const ENRICHMENT_STATUSES = ['UNKNOWN', 'HAS_ROWS', 'NO_ROWS', 'FETCH_FAILED'] as const;
const REGION_MAPPING_STATUSES = [
	'MATCHED_EXACT',
	'MATCHED_BY_NORMALIZATION',
	'MATCHED_BY_ALIAS',
	'NEEDS_REVIEW',
	'UNMATCHED'
] as const;
const DATA_QUALITY_FLAGS = [
	'MISSING_SCHEDULE',
	'MISSING_AMOUNT',
	'PUBLISHED_BASE_PRICE_MISSING',
	'LOCAL_RESTRICTED_WITHOUT_REGION',
	'INDUSTRY_RESTRICTED_WITHOUT_INDUSTRY',
	'ORIGINAL_NOTICE_MISSING'
] as const;
const QUICK_FILTERS = [
	'ACTION_REQUIRED',
	'ENRICHMENT_INCOMPLETE',
	'COLLECTION_FAILED',
	'A_VALUE_REVIEW',
	'BASE_AMOUNT_MISSING',
	'REGION_REVIEW',
	'INDUSTRY_MISSING',
	'DATA_ANOMALY',
	'CLOSING_TODAY',
	'CHANGED_OR_CANCELLED'
] as const;

export function parseBidNoticeQuery(searchParams: URLSearchParams): BidNoticeQuery {
	const dateType = enumValue(searchParams.get('dateType'), DATE_TYPES) ?? 'BID_CLOSE';
	const legacyFrom = parseDate(searchParams.get('bidCloseFrom'));
	const legacyTo = parseDate(searchParams.get('bidCloseTo'));
	const parsedPage = strictInteger(searchParams.get('page')) ?? 0;
	const parsedSize = strictInteger(searchParams.get('size')) ?? 20;

	return {
		keyword: normalizedText(searchParams.get('keyword')),
		bidType: enumValue(searchParams.get('bidType'), BID_TYPES),
		statuses: enumValues(searchParams, 'status', STATUSES),
		scheduleStatus: enumValue(searchParams.get('scheduleStatus'), SCHEDULE_STATUSES),
		dateType,
		from: parseDate(searchParams.get('from')) ?? legacyFrom,
		to: parseDate(searchParams.get('to')) ?? legacyTo,
		industryKeyword: normalizedText(searchParams.get('industryKeyword')),
		participationRegionKeyword: normalizedText(searchParams.get('participationRegionKeyword')),
		eligibilityFlags: enumValues(searchParams, 'eligibilityFlag', ELIGIBILITY_FLAGS),
		contractMethods: enumValues(searchParams, 'contractMethod', CONTRACT_METHODS),
		amountType: enumValue(searchParams.get('amountType'), AMOUNT_TYPES) ?? 'BASE_PRICE',
		minAmount: nonNegativeInteger(searchParams.get('minAmount')),
		maxAmount: nonNegativeInteger(searchParams.get('maxAmount')),
		amountPresence: enumValue(searchParams.get('amountPresence'), AMOUNT_PRESENCES),
		lowerBoundRateMin: percentage(searchParams.get('lowerBoundRateMin')),
		lowerBoundRateMax: percentage(searchParams.get('lowerBoundRateMax')),
		baseAmountStatuses: enumValues(searchParams, 'baseAmountStatus', BASE_AMOUNT_STATUSES),
		aValueStatuses: enumValues(searchParams, 'aValueStatus', A_VALUE_STATUSES),
		participationRegionStatuses: enumValues(
			searchParams,
			'participationRegionStatus',
			ENRICHMENT_STATUSES
		),
		regionMappingStatuses: enumValues(searchParams, 'regionMappingStatus', REGION_MAPPING_STATUSES),
		dataQualityFlags: enumValues(searchParams, 'dataQuality', DATA_QUALITY_FLAGS),
		quickFilters: enumValues(searchParams, 'quickFilter', QUICK_FILTERS),
		sort: enumValue(searchParams.get('sort'), SORTS) ?? 'BID_CLOSE_ASC',
		size: [20, 50, 100].includes(parsedSize) ? parsedSize : 20,
		page: Number.isInteger(parsedPage) && parsedPage >= 0 ? parsedPage : 0
	};
}

export function buildSupportedBidNoticeApiParams(query: BidNoticeQuery): URLSearchParams {
	const searchParams = new URLSearchParams({
		page: String(query.page),
		size: String(query.size),
		sort: supportedSortParameter(query.sort)
	});
	if (query.keyword) searchParams.set('keyword', query.keyword);
	if (query.bidType) searchParams.append('bidTypes', query.bidType);
	appendValues(searchParams, 'statuses', query.statuses);
	if (query.scheduleStatus) {
		searchParams.append('progressStates', progressStateParameter(query.scheduleStatus));
	}
	appendValues(searchParams, 'contractMethods', query.contractMethods);

	if (isBidNoticeDateRangeValid(query)) {
		const dateParameters = supportedDateParameters(query.dateType);
		if (dateParameters) {
			if (query.from) searchParams.set(dateParameters.from, query.from);
			if (query.to) searchParams.set(dateParameters.to, query.to);
		}
	}
	if (
		query.amountType === 'ESTIMATED_PRICE' &&
		isBidNoticeAmountRangeValid(query) &&
		query.amountPresence == null
	) {
		if (query.minAmount != null) searchParams.set('estimatedPriceMin', String(query.minAmount));
		if (query.maxAmount != null) searchParams.set('estimatedPriceMax', String(query.maxAmount));
	}
	return searchParams;
}

export function buildAdminBidNoticeApiParams(query: BidNoticeQuery): URLSearchParams {
	const searchParams = new URLSearchParams({
		page: String(query.page),
		size: String(query.size),
		sort: query.sort,
		dateType: query.dateType,
		amountType: query.amountType
	});
	if (query.keyword) searchParams.set('keyword', query.keyword);
	if (query.bidType) searchParams.set('bidType', query.bidType);
	appendValues(searchParams, 'status', query.statuses);
	if (query.scheduleStatus) searchParams.set('scheduleStatus', query.scheduleStatus);
	if (isBidNoticeDateRangeValid(query)) {
		if (query.from) searchParams.set('from', query.from);
		if (query.to) searchParams.set('to', query.to);
	}
	if (query.industryKeyword) searchParams.set('industryKeyword', query.industryKeyword);
	if (query.participationRegionKeyword) {
		searchParams.set('participationRegionKeyword', query.participationRegionKeyword);
	}
	appendValues(searchParams, 'eligibilityFlag', query.eligibilityFlags);
	appendValues(searchParams, 'contractMethod', query.contractMethods);
	if (isBidNoticeAmountRangeValid(query)) {
		if (query.minAmount != null) searchParams.set('minAmount', String(query.minAmount));
		if (query.maxAmount != null) searchParams.set('maxAmount', String(query.maxAmount));
	}
	if (query.amountPresence) searchParams.set('amountPresence', query.amountPresence);
	if (query.lowerBoundRateMin != null) {
		searchParams.set('lowerBoundRateMin', String(query.lowerBoundRateMin));
	}
	if (query.lowerBoundRateMax != null) {
		searchParams.set('lowerBoundRateMax', String(query.lowerBoundRateMax));
	}
	appendValues(searchParams, 'baseAmountStatus', query.baseAmountStatuses);
	appendValues(searchParams, 'aValueStatus', query.aValueStatuses);
	appendValues(searchParams, 'participationRegionStatus', query.participationRegionStatuses);
	appendValues(searchParams, 'regionMappingStatus', query.regionMappingStatuses);
	appendValues(searchParams, 'dataQuality', query.dataQualityFlags);
	appendValues(searchParams, 'quickFilter', query.quickFilters);
	return searchParams;
}

export function getAppliedBidNoticeFilterChips(query: BidNoticeQuery): BidNoticeFilterChip[] {
	const chips: BidNoticeFilterChip[] = [];
	const add = (key: string, label: string) => chips.push({ key, label, pending: false });

	if (query.keyword) add('keyword', `검색어: ${query.keyword}`);
	if (query.bidType) add('bidType', `업무: ${bidTypeLabel(query.bidType)}`);
	if (query.statuses.length) {
		add('status', selectionLabel('공고 상태', query.statuses, bidNoticeStatusLabel));
	}
	if (query.scheduleStatus) {
		add('scheduleStatus', `진행: ${bidNoticeScheduleStatusLabel(query.scheduleStatus)}`);
	}
	if (isBidNoticeDateRangeValid(query) && (query.from || query.to)) {
		add(
			'date',
			`${bidNoticeDateTypeLabel(query.dateType)}: ${query.from ?? '처음'}–${query.to ?? '제한 없음'}`
		);
	}
	if (query.contractMethods.length) {
		add('contractMethod', selectionLabel('계약 방식', query.contractMethods, contractMethodLabel));
	}
	if (
		isBidNoticeAmountRangeValid(query) &&
		(query.amountPresence || query.minAmount != null || query.maxAmount != null)
	) {
		add(
			'amount',
			query.amountPresence
				? `${amountTypeLabel(query.amountType)}: ${amountPresenceLabel(query.amountPresence)}`
				: `${amountTypeLabel(query.amountType)} 조건`
		);
	}
	if (query.industryKeyword) add('industryKeyword', `업종: ${query.industryKeyword}`);
	if (query.participationRegionKeyword) {
		add('participationRegionKeyword', `지역: ${query.participationRegionKeyword}`);
	}
	if (query.eligibilityFlags.length) {
		add(
			'eligibilityFlag',
			selectionLabel('참가 조건', query.eligibilityFlags, eligibilityFlagLabel)
		);
	}
	if (query.lowerBoundRateMin != null || query.lowerBoundRateMax != null) {
		add('lowerBoundRate', '낙찰하한율 범위');
	}
	if (query.baseAmountStatuses.length) {
		add(
			'baseAmountStatus',
			selectionLabel('기초금액 상태', query.baseAmountStatuses, baseAmountStatusLabel)
		);
	}
	if (query.aValueStatuses.length) {
		add('aValueStatus', selectionLabel('A값 상태', query.aValueStatuses, aValueStatusLabel));
	}
	if (query.participationRegionStatuses.length) {
		add(
			'participationRegionStatus',
			selectionLabel(
				'지역 수집 상태',
				query.participationRegionStatuses,
				participationRegionStatusLabel
			)
		);
	}
	if (query.regionMappingStatuses.length) {
		add(
			'regionMappingStatus',
			selectionLabel('지역 매핑 상태', query.regionMappingStatuses, regionMappingStatusLabel)
		);
	}
	if (query.dataQualityFlags.length) {
		add('dataQuality', selectionLabel('데이터 이상', query.dataQualityFlags, dataQualityFlagLabel));
	}
	if (query.quickFilters.length) {
		add('quickFilter', selectionLabel('빠른 필터', query.quickFilters, quickFilterLabel));
	}
	if (query.sort !== 'BID_CLOSE_ASC') {
		add('sort', `정렬: ${bidNoticeSortLabel(query.sort, query.amountType)}`);
	}

	return chips;
}

export function getPendingBidNoticeFilterChips(query: BidNoticeQuery): BidNoticeFilterChip[] {
	void query;
	return [];
}

export function hasSupportedBidNoticeFilters(query: BidNoticeQuery): boolean {
	return getAppliedBidNoticeFilterChips(query).length > 0;
}

export function isBidNoticeDateRangeValid(query: BidNoticeQuery): boolean {
	return !(query.from && query.to && query.from > query.to);
}

export function isBidNoticeAmountRangeValid(query: BidNoticeQuery): boolean {
	return !(query.minAmount != null && query.maxAmount != null && query.minAmount > query.maxAmount);
}

function normalizedText(value: string | null): string | undefined {
	return value?.trim() || undefined;
}

function parseDate(value: string | null): string | undefined {
	if (!value || !DATE_PATTERN.test(value)) return undefined;
	const [year, month, day] = value.split('-').map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	return date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
		? value
		: undefined;
}

function strictInteger(value: string | null): number | undefined {
	if (!value || !/^\d+$/.test(value)) return undefined;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) ? parsed : undefined;
}

function nonNegativeNumber(value: string | null): number | undefined {
	if (!value?.trim()) return undefined;
	const parsed = Number(value);
	return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function nonNegativeInteger(value: string | null): number | undefined {
	const parsed = nonNegativeNumber(value);
	return parsed != null && Number.isSafeInteger(parsed) ? parsed : undefined;
}

function percentage(value: string | null): number | undefined {
	const parsed = nonNegativeNumber(value);
	return parsed != null && parsed <= 100 ? parsed : undefined;
}

function enumValue<const T extends readonly string[]>(
	value: string | null,
	allowed: T
): T[number] | undefined {
	return value && allowed.includes(value) ? (value as T[number]) : undefined;
}

function enumValues<const T extends readonly string[]>(
	searchParams: URLSearchParams,
	key: string,
	allowed: T
): T[number][] {
	return [...new Set(searchParams.getAll(key))]
		.filter((value) => allowed.includes(value))
		.map((value) => value as T[number]);
}

function selectionLabel<T extends string>(
	prefix: string,
	values: T[],
	label: (value: T) => string
): string {
	return values.length === 1 ? `${prefix}: ${label(values[0])}` : `${prefix} ${values.length}개`;
}

function appendValues(searchParams: URLSearchParams, key: string, values: string[]): void {
	for (const value of values) searchParams.append(key, value);
}

function progressStateParameter(status: BidNoticeScheduleStatus): string {
	return status === 'OPENED' ? 'RESULT_AVAILABLE' : status;
}

function supportedDateParameters(
	dateType: BidNoticeDateType
): { from: string; to: string } | undefined {
	if (dateType === 'BID_CLOSE') return { from: 'bidCloseFrom', to: 'bidCloseTo' };
	if (dateType === 'NOTICE_PUBLISHED') {
		return { from: 'noticePublishedFrom', to: 'noticePublishedTo' };
	}
	return undefined;
}

function supportedSortParameter(sort: BidNoticeSort): string {
	return {
		BID_CLOSE_ASC: 'bidCloseAt,asc',
		BID_CLOSE_DESC: 'bidCloseAt,asc',
		UPDATED_DESC: 'noticePublishedAt,desc',
		AMOUNT_DESC: 'estimatedPrice,desc'
	}[sort];
}
