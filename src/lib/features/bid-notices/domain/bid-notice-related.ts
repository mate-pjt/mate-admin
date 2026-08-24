import type { BidType, ValueAvailability } from './bid-notice';

export type BidNoticeRelationType = 'INDUSTRY' | 'DETAILED_ITEM' | 'ITEM_CLASSIFICATION';

export interface BidNoticeRelatedItem {
	bidNoticeId: string;
	bidClsfcNo: string | null;
	knownClassificationCount: number;
	noticeName: string;
	bidType: BidType;
	participationRegionDisplayName: string | null;
	noticePublishedAt: string | null;
	projectAmount: number | null;
	projectAmountAvailability: ValueAvailability;
}

export interface BidNoticeRelatedSlice {
	relationType: BidNoticeRelationType | null;
	items: BidNoticeRelatedItem[];
	page: number;
	size: number;
	hasNext: boolean;
}

/** 현재 상세의 업무 유형과 Backend가 고른 relation·target 업무 유형이 다르면 section을 실패시킨다. */
export function assertBidNoticeRelatedSourceContract(
	sourceBidType: BidType,
	slice: BidNoticeRelatedSlice
): void {
	const relationMatchesSource =
		slice.relationType === null ||
		sourceBidType === 'SERVICE' ||
		(sourceBidType === 'CONSTRUCTION' && slice.relationType === 'INDUSTRY') ||
		(sourceBidType === 'GOODS' &&
			(slice.relationType === 'DETAILED_ITEM' || slice.relationType === 'ITEM_CLASSIFICATION'));
	const targetsMatchSource = slice.items.every(({ bidType }) => bidType === sourceBidType);
	if (!relationMatchesSource || !targetsMatchSource) {
		throw new Error('관련 최근공고의 업무 유형을 확인할 수 없습니다.');
	}
}
