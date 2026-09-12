import { describe, expect, it } from 'vitest';
import {
	coverageDayNavigation,
	coverageErrorMessage,
	coverageScopeBadge,
	coverageSlotBadge,
	coverageSlotLabel,
	currentKstMonth,
	formatCoverageSeconds,
	hasCoverageSelection,
	listCoverageBadge
} from './collection-coverage-presentation';
import { CoverageQueryError } from './collection-coverage-error';
import type { CoverageSlot } from './collection-coverage';

const verifiedSlot: CoverageSlot['listCoverage'] = {
	operation: { kind: 'known', value: 'BID_NOTICE_LIST' },
	coverageStatus: { kind: 'known', value: 'VERIFIED' },
	scopeStatus: { kind: 'known', value: 'FULL' },
	hasGracePeriod: false,
	hasFuturePeriod: false,
	activeAttemptCount: 0,
	groups: []
};

describe('coverage presentation policy', () => {
	it.each([
		[{ hasFuturePeriod: true }, '미래 포함', '미래'],
		[{ hasGracePeriod: true }, '유예 포함', '유예'],
		[{ scopeStatus: { kind: 'known', value: 'PARTIAL' } }, '일부 관리', '일부 관리'],
		[
			{
				hasFuturePeriod: true,
				hasGracePeriod: true,
				scopeStatus: { kind: 'known', value: 'PARTIAL' }
			},
			'미래 포함 · 유예 포함 · 일부 관리',
			'미래 · 유예 · 일부 관리'
		]
	] as const)(
		'qualifies verified eligible coverage using actual slot conditions %j',
		(conditions, context, compactContext) => {
			const input = { ...verifiedSlot, ...conditions };
			expect(coverageSlotBadge(input)).toEqual({
				label: `확인 대상분 완료 · ${context}`,
				tone: 'info',
				compactLabel: '대상 완료',
				compactContext
			});
			expect(input.coverageStatus).toEqual({ kind: 'known', value: 'VERIFIED' });
		}
	);
	it('keeps full unqualified completion green but unknown or outside scope cannot imply whole-slot completion', () => {
		expect(coverageSlotBadge(verifiedSlot)).toEqual({
			label: '검증 완료',
			tone: 'success',
			compactLabel: '완료',
			compactContext: ''
		});
		expect(
			coverageSlotBadge({ ...verifiedSlot, scopeStatus: { kind: 'unknown', raw: 'NEW_SCOPE' } })
		).toEqual({
			label: '확인 대상분 완료 · 관리 범위 미확인',
			tone: 'neutral',
			compactLabel: '대상 완료',
			compactContext: '관리 미확인'
		});
		expect(
			coverageSlotBadge({ ...verifiedSlot, scopeStatus: { kind: 'known', value: 'OUTSIDE_SCOPE' } })
				.tone
		).toBe('info');
	});
	it('does not replace unknown operation or coverage with conditional completion', () => {
		for (const unknown of [
			{ operation: { kind: 'unknown', raw: 'NEW_OPERATION' } },
			{ coverageStatus: { kind: 'unknown', raw: 'NEW_STATUS' } }
		] as const) {
			const result = coverageSlotBadge({
				...verifiedSlot,
				...unknown,
				hasFuturePeriod: true,
				hasGracePeriod: true,
				scopeStatus: { kind: 'unknown', raw: 'NEW_SCOPE' }
			});
			expect(result.tone).toBe('neutral');
			expect(result.label).not.toContain('완료');
			expect(result.label).toContain('미래 포함 · 유예 포함 · 관리 범위 미확인');
		}
	});
	it('chooses the KST month across UTC midnight without classifying coverage', () => {
		expect(currentKstMonth(new Date('2026-08-31T15:00:00Z'))).toEqual({
			startDate: '2026-09-01',
			endDate: '2026-09-30'
		});
		expect(currentKstMonth(new Date('2024-02-01T00:00:00Z')).endDate).toBe('2024-02-29');
	});
	it('does not replace partial or empty explicit input with a default month', () => {
		expect(hasCoverageSelection(new URLSearchParams())).toBe(false);
		expect(hasCoverageSelection(new URLSearchParams('businessType='))).toBe(true);
		expect(hasCoverageSelection(new URLSearchParams('startDate=2026-09-10'))).toBe(true);
	});
	it('keeps unknown operation out of completion color', () => {
		expect(
			listCoverageBadge({ kind: 'unknown', raw: 'NEW' }, { kind: 'known', value: 'VERIFIED' })
		).toEqual({ label: '조회 종류 미확인', tone: 'neutral' });
		expect(
			listCoverageBadge(
				{ kind: 'known', value: 'BID_NOTICE_LIST' },
				{ kind: 'known', value: 'VERIFIED' }
			).tone
		).toBe('success');
		expect(
			listCoverageBadge(
				{ kind: 'known', value: 'BID_NOTICE_LIST' },
				{ kind: 'unknown', raw: 'NEW' }
			).tone
		).toBe('neutral');
	});
	it('separates scope partial from coverage partial and does not turn time sums into days', () => {
		expect(coverageScopeBadge({ kind: 'known', value: 'PARTIAL' }).label).toBe('일부 관리');
		expect(formatCoverageSeconds(172801)).toBe('48시간 0분 1초');
		expect(coverageSlotLabel('2026-09-10T14:30:00Z', '2026-09-10T15:00:00Z')).toBe(
			'23:30–다음 날 00:00'
		);
	});
	it('keeps direct day navigation valid while rejecting partial return ranges and conflicting dates', () => {
		expect(coverageDayNavigation('2026-09-10', new URLSearchParams('businessType=GOODS'))).toEqual({
			startDate: '2026-09-10',
			endDate: '2026-09-10',
			businessType: 'GOODS'
		});
		expect(() =>
			coverageDayNavigation('2026-09-10', new URLSearchParams('startDate=2026-09-01'))
		).toThrow(CoverageQueryError);
		expect(() =>
			coverageDayNavigation('2026-09-10', new URLSearchParams('date=2026-09-11'))
		).toThrow(CoverageQueryError);
	});
	it('does not describe undeployed API as zero rows', () => {
		expect(coverageErrorMessage({ kind: 'not-found', status: 404 }).description).toContain(
			'빈 데이터라는 뜻은 아닙니다'
		);
		expect(coverageErrorMessage({ kind: 'contract', status: null }).title).toBe(
			'응답 형식을 확인할 수 없습니다.'
		);
	});
});
