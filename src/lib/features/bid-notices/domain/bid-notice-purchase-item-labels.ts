import type { StatusTone } from '$lib/ui/status-badge/status-tone';
import type { PurchaseItemSectionStatus } from './bid-notice-purchase-item';
import type { BidNoticePurchaseItem } from './bid-notice-purchase-item';

const labels: Record<PurchaseItemSectionStatus, string> = {
	UNKNOWN: '수집 전',
	HAS_ROWS: '품목 있음',
	NO_ROWS: '품목 없음',
	FETCH_FAILED: '최근 수집 실패'
};

const tones: Record<PurchaseItemSectionStatus, StatusTone> = {
	UNKNOWN: 'neutral',
	HAS_ROWS: 'success',
	NO_ROWS: 'info',
	FETCH_FAILED: 'danger'
};

export const purchaseItemStatusLabel = (status: PurchaseItemSectionStatus): string =>
	labels[status];

export const purchaseItemStatusTone = (status: PurchaseItemSectionStatus): StatusTone =>
	tones[status];

/** Backend의 규격 제공 방식을 값과 분리해 본문·문서 참조·원천 미제공를 그대로 표시한다. */
export function purchaseItemSpecificationPresentation(
	item: Pick<BidNoticePurchaseItem, 'specification' | 'specificationType'>
): { type: string; value: string } {
	switch (item.specificationType) {
		case 'INLINE_TEXT':
			return {
				type: '본문 제공',
				value: item.specification ?? '본문 값 누락 · 상태 계약 확인 필요'
			};
		case 'DOCUMENT_REFERENCE':
			return { type: '문서 참조', value: item.specification ?? '첨부 문서에서 확인' };
		case 'SOURCE_NOT_PROVIDED':
			return { type: '원천 미제공', value: '규격 원천이 제공되지 않았습니다.' };
	}
}
