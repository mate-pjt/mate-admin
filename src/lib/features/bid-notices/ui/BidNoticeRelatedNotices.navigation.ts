import { resolve } from '$app/paths';
import { formatNumber } from '$lib/ui/format';
import type { ValueAvailability } from '../domain/bid-notice';
import { availableValueLabel } from '../domain/bid-notice-labels';
import type { BidNoticeRelatedItem, BidNoticeRelationType } from '../domain/bid-notice-related';

export function relatedNoticeSectionTitle(relationType: BidNoticeRelationType): string {
	return relationType === 'INDUSTRY' ? '같은 업종 최근공고' : '같은 품목 최근공고';
}

/** 검증된 target identity와 목록 복귀 위치만 새 상세 URL에 넣어 현재 상세의 임시 상태를 넘기지 않는다. */
export function relatedNoticeHref(item: BidNoticeRelatedItem, listHref: string): string {
	const params = new URLSearchParams();
	if (item.bidClsfcNo !== null) params.set('bidClsfcNo', item.bidClsfcNo);
	params.set('returnTo', listHref);
	return `${resolve(`/bid-notices/${encodeURIComponent(item.bidNoticeId)}`)}?${params.toString()}`;
}

export function relatedNoticeTextLabel(value: string | null): string {
	return value === null ? '미제공' : value;
}

export function relatedNoticeProjectAmountLabel(
	value: number | null,
	availability: ValueAvailability
): string {
	return availableValueLabel(availability, value, (provided) => `${formatNumber(provided)}원`);
}
