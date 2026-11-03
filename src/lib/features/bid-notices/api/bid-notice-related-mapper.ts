import type { BidType } from '../domain/bid-notice';
import type { ValueAvailability } from '../domain/bid-notice';
import type {
	BidNoticeRelatedItem,
	BidNoticeRelatedSlice,
	BidNoticeRelationType
} from '../domain/bid-notice-related';

const RELATED_NOTICE_CONTRACT_ERROR = '관련 최근공고 응답 형식을 확인할 수 없습니다.';
const RELATION_TYPES: BidNoticeRelationType[] = [
	'INDUSTRY',
	'DETAILED_ITEM',
	'ITEM_CLASSIFICATION'
];
const BID_TYPES: BidType[] = ['CONSTRUCTION', 'SERVICE', 'GOODS'];
const VALUE_AVAILABILITIES: ValueAvailability[] = [
	'PROVIDED',
	'NOT_EVALUATED',
	'SOURCE_NOT_PROVIDED',
	'NOT_APPLICABLE',
	'INCOMPLETE_INPUT',
	'INVALID_SOURCE'
];

/** Backend Slice를 허용된 카드 필드만 가진 Admin model로 옮기고 순서와 nullable 값을 보존한다. */
export function mapBidNoticeRelatedSlice(value: unknown): BidNoticeRelatedSlice {
	if (!isRecord(value)) throw contractError();
	const relationType = value.relationType;
	if (!isRelationType(relationType) || !Array.isArray(value.items)) {
		throw contractError();
	}
	if (
		!Number.isSafeInteger(value.page) ||
		value.page !== 0 ||
		!Number.isSafeInteger(value.size) ||
		value.size !== 3 ||
		typeof value.hasNext !== 'boolean' ||
		value.items.length > value.size
	) {
		throw contractError();
	}

	const items = value.items.map((item) => mapBidNoticeRelatedItem(item, relationType));
	if (relationType === null && items.length > 0) throw contractError();
	if ((relationType === null || items.length === 0) && value.hasNext) throw contractError();
	if (value.hasNext && items.length !== value.size) throw contractError();
	if (new Set(items.map(({ bidNoticeId }) => bidNoticeId)).size !== items.length) {
		throw contractError();
	}
	if (new Set(items.map(({ bidType }) => bidType)).size > 1) throw contractError();

	return {
		relationType,
		items,
		page: value.page,
		size: value.size,
		hasNext: value.hasNext
	};
}

/** relation 근거가 정한 target scope를 바꾸지 않도록 count와 canonical identity를 함께 검증한다. */
function mapBidNoticeRelatedItem(
	value: unknown,
	relationType: BidNoticeRelationType | null
): BidNoticeRelatedItem {
	if (!isRecord(value)) throw contractError();

	const bidNoticeId = mapBidNoticeId(value.bidNoticeId);
	const bidClsfcNo = value.bidClsfcNo;
	const knownClassificationCount = value.knownClassificationCount;
	const bidType = value.bidType;
	const projectAmountAvailability = value.projectAmountAvailability;
	if (!isBidType(bidType)) throw contractError();
	if (
		!(bidClsfcNo === null || isCanonicalBidClsfcNo(bidClsfcNo)) ||
		!Number.isSafeInteger(knownClassificationCount) ||
		typeof knownClassificationCount !== 'number' ||
		knownClassificationCount < 0 ||
		(knownClassificationCount === 0 && bidClsfcNo !== null) ||
		(relationType === 'INDUSTRY' && bidClsfcNo !== null) ||
		((relationType === 'DETAILED_ITEM' || relationType === 'ITEM_CLASSIFICATION') &&
			(knownClassificationCount === 0 || bidClsfcNo === null)) ||
		(bidType === 'CONSTRUCTION' && (knownClassificationCount !== 0 || bidClsfcNo !== null)) ||
		(relationType === 'INDUSTRY' && bidType === 'GOODS') ||
		((relationType === 'DETAILED_ITEM' || relationType === 'ITEM_CLASSIFICATION') &&
			bidType === 'CONSTRUCTION') ||
		typeof value.noticeName !== 'string' ||
		value.noticeName.trim().length === 0 ||
		!isNullableString(value.participationRegionDisplayName) ||
		!isNullableDateTime(value.noticePublishedAt) ||
		!isValueAvailability(projectAmountAvailability) ||
		!isNullableProjectAmount(value.projectAmount) ||
		(projectAmountAvailability === 'PROVIDED') !== (value.projectAmount !== null)
	) {
		throw contractError();
	}

	return {
		bidNoticeId,
		bidClsfcNo,
		knownClassificationCount,
		noticeName: value.noticeName,
		bidType,
		participationRegionDisplayName: value.participationRegionDisplayName,
		noticePublishedAt: value.noticePublishedAt,
		projectAmount: value.projectAmount,
		projectAmountAvailability
	};
}

/** JSON number는 정밀도가 보장되는 양의 정수만 받고 문자열 identity는 원문을 숫자로 바꾸지 않는다. */
function mapBidNoticeId(value: unknown): string {
	if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return String(value);
	if (typeof value === 'string' && /^[1-9][0-9]*$/.test(value)) return value;
	throw contractError();
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRelationType(value: unknown): value is BidNoticeRelationType | null {
	return value === null || RELATION_TYPES.includes(value as BidNoticeRelationType);
}

function isBidType(value: unknown): value is BidType {
	return BID_TYPES.includes(value as BidType);
}

/** 관련공고의 분류 번호 0과 앞자리 0 없는 양의 정수 원문을 허용한다. */
function isCanonicalBidClsfcNo(value: unknown): value is string {
	return typeof value === 'string' && /^(?:0|[1-9][0-9]{0,49})$/.test(value);
}

function isNullableString(value: unknown): value is string | null {
	return value === null || typeof value === 'string';
}

/** 기존 날짜 formatter가 LocalDateTime·offset 문자열을 안전하게 Date로 바꿀 수 있는지만 확인한다. */
function isNullableDateTime(value: unknown): value is string | null {
	return value === null || (typeof value === 'string' && !Number.isNaN(Date.parse(value)));
}

function isNullableProjectAmount(value: unknown): value is number | null {
	return value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
}

function isValueAvailability(value: unknown): value is ValueAvailability {
	return VALUE_AVAILABILITIES.includes(value as ValueAvailability);
}

function contractError(): Error {
	return new Error(RELATED_NOTICE_CONTRACT_ERROR);
}
