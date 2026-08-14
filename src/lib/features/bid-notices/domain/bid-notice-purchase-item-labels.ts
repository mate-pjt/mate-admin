import type { StatusTone } from '$lib/ui/status-badge/status-tone';
import type { PurchaseItemSectionStatus } from './bid-notice-purchase-item';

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
