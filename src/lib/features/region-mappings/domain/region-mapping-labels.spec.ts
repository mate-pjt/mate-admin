import { describe, expect, it } from 'vitest';
import type { RegionMappingSummary } from './region-mapping';
import { regionMappingApplicationLabel, regionMappingValidityLabel } from './region-mapping-labels';

const mapping: RegionMappingSummary = {
	id: '1',
	mappingKey: 'SEOUL',
	searchRegion: { id: '1', code: '11', name: '서울특별시' },
	targetRegion: { id: '2', code: '11010', name: '옛 서울시' },
	includeDescendants: true,
	relationType: 'RENAMED_OR_RECODED',
	confidence: 'HIGH',
	reviewStatus: 'APPROVED',
	autoApply: true,
	validFrom: null,
	validTo: null,
	source: '고시',
	evidenceCount: 1,
	updatedAt: '2026-07-29T00:00:00Z'
};

describe('region mapping operational labels', () => {
	it('requires both approval and auto apply for an applied mapping', () => {
		expect(regionMappingApplicationLabel(mapping)).toBe('검색 적용 중');
		expect(regionMappingApplicationLabel({ ...mapping, reviewStatus: 'NEEDS_REVIEW' })).toBe(
			'검색 미적용'
		);
	});

	it('derives scheduled and expired validity from the effective period', () => {
		const now = new Date('2026-07-29T00:00:00Z');
		expect(regionMappingValidityLabel({ ...mapping, validFrom: '2026-08-01T00:00:00Z' }, now)).toBe(
			'적용 예정'
		);
		expect(regionMappingValidityLabel({ ...mapping, validTo: '2026-07-01T00:00:00Z' }, now)).toBe(
			'기간 만료'
		);
	});

	it('treats date-only validity as inclusive in the Seoul calendar', () => {
		const duringKoreanDay = new Date('2026-07-29T14:59:59Z');
		expect(
			regionMappingValidityLabel(
				{ ...mapping, validFrom: '2026-07-29', validTo: '2026-07-29' },
				duringKoreanDay
			)
		).toBe('현재 유효');
	});

	it('does not call a scheduled or expired rule applied', () => {
		const now = new Date('2026-07-29T00:00:00Z');
		expect(regionMappingApplicationLabel({ ...mapping, validFrom: '2026-08-01' }, now)).toBe(
			'검색 적용 예정'
		);
		expect(regionMappingApplicationLabel({ ...mapping, validTo: '2026-07-01' }, now)).toBe(
			'검색 적용 종료'
		);
	});
});
