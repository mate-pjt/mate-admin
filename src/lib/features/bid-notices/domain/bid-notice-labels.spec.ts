import { describe, expect, it } from 'vitest';
import {
	aValueStatusLabel,
	baseAmountStatusLabel,
	bidNoticeDataQualityLabel,
	contractMethodLabel,
	isPurchaseItemCollectionTarget,
	missingBasePriceLabel,
	regionMappingStatusLabel
} from './bid-notice-labels';

describe('bid notice operational labels', () => {
	it('distinguishes an unchecked base price from a confirmed missing value', () => {
		expect(missingBasePriceLabel('UNCHECKED')).toBe('기초금액 확인 전');
		expect(missingBasePriceLabel('PUBLISHED')).toBe('기초금액 값 누락');
		expect(missingBasePriceLabel('RECHECK_EXHAUSTED')).toBe('기초금액 재확인 실패');
	});

	it('uses explicit labels for review and failure states', () => {
		expect(baseAmountStatusLabel('RECHECK_EXHAUSTED')).toBe('기초금액 재확인 실패');
		expect(aValueStatusLabel('RECONCILIATION_REQUIRED')).toBe('A값 검토 필요');
		expect(aValueStatusLabel('RECHECK_EXHAUSTED')).toBe('A값 재확인 실패');
		expect(regionMappingStatusLabel('NEEDS_REVIEW')).toBe('매핑 검토 필요');
		expect(regionMappingStatusLabel('UNMATCHED')).toBe('매핑 실패');
	});

	it('uses explicit administrator data-quality labels', () => {
		expect(bidNoticeDataQualityLabel('HEALTHY')).toBe('데이터 정상');
		expect(bidNoticeDataQualityLabel('ACTION_REQUIRED')).toBe('조치 필요');
		expect(bidNoticeDataQualityLabel('COLLECTION_FAILED')).toBe('수집 실패');
	});

	it('shows purchase items only for goods and translates contract methods', () => {
		expect(isPurchaseItemCollectionTarget('GOODS')).toBe(true);
		expect(isPurchaseItemCollectionTarget('CONSTRUCTION')).toBe(false);
		expect(isPurchaseItemCollectionTarget('SERVICE')).toBe(false);
		expect(contractMethodLabel('PRIVATE')).toBe('수의계약');
	});
});
