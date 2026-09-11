import { describe, expect, it } from 'vitest';
import type { CoverageSlot } from './collection-coverage';
import { expectedCoverageGroups } from './collection-coverage-query';
import {
	coverageRangeRequestSelection,
	coverageSlotRequestSelection
} from './coverage-request-selection';

describe('actual coverage selection for request entry', () => {
	it('converts inclusive KST days to exact UTC boundaries and keeps the actual subset', () => {
		const groups = expectedCoverageGroups('GOODS');
		expect(
			coverageRangeRequestSelection({
				startDate: '2026-09-09',
				endDate: '2026-09-10',
				expectedGroups: groups
			})
		).toEqual({
			windowStart: '2026-09-08T15:00:00Z',
			windowEndExclusive: '2026-09-10T15:00:00Z',
			expectedGroups: groups
		});
	});
	it('does not clip a 93-day future selection', () => {
		const result = coverageRangeRequestSelection({
			startDate: '2026-09-01',
			endDate: '2026-12-02',
			expectedGroups: expectedCoverageGroups()
		});
		expect(result.windowStart).toBe('2026-08-31T15:00:00Z');
		expect(result.windowEndExclusive).toBe('2026-12-02T15:00:00Z');
	});
	it('keeps the last supported date boundary for the route to reject rather than silently adjust', () => {
		expect(
			coverageRangeRequestSelection({
				startDate: '9998-12-31',
				endDate: '9998-12-31',
				expectedGroups: expectedCoverageGroups()
			}).windowEndExclusive
		).toBe('9998-12-31T15:00:00Z');
	});
	it('preserves real slot window and exact one-group choice without evidence-only narrowing', () => {
		const groups = expectedCoverageGroups('CONSTRUCTION');
		const slot = {
			windowStart: '2026-09-09T15:00:00Z',
			windowEndExclusive: '2026-09-09T15:30:00Z',
			listCoverage: { groups }
		} as CoverageSlot;
		expect(coverageSlotRequestSelection(slot).expectedGroups).toEqual(groups);
		expect(coverageSlotRequestSelection(slot, groups[1])).toEqual({
			windowStart: slot.windowStart,
			windowEndExclusive: slot.windowEndExclusive,
			expectedGroups: [groups[1]]
		});
		expect(() => coverageSlotRequestSelection(slot, expectedCoverageGroups('GOODS')[0])).toThrow();
	});
});
