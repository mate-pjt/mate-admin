import { describe, expect, it } from 'vitest';
import { expectedCoverageGroups } from '$lib/features/collection-coverage/domain/collection-coverage-query';
import {
	isRangeId,
	isRangeRequestKey,
	normalizeRangeCreateInput,
	normalizeRangeGroups,
	normalizeRangePreviewInput,
	normalizeRangeSelection,
	rangeInstantNanos
} from './range-collection-input';
import { RangeInputError } from './range-collection-error';
import type { RangeCreateInput } from './range-collection';

const selection = {
	windowStart: '2026-09-09T15:00:00.000000000Z',
	windowEndExclusive: '2026-09-10T15:00:00Z',
	expectedGroups: expectedCoverageGroups()
};
const input: RangeCreateInput = {
	selection,
	mode: 'MISSING_ONLY',
	pageSize: 1000,
	requestKey: '12345678-1234-1234-1234-123456789abc',
	reason: ' 확인 필요 ',
	forceConfirmed: false,
	preview: { previewedAt: '2020-01-01T00:00:00.123456789Z', stateFingerprint: 'a'.repeat(64) }
};

describe('range collection inputs', () => {
	it('preserves explicit details only for FORCE and keeps omitted profile as legacy LIST_ONLY', () => {
		expect(normalizeRangePreviewInput(input).collectionProfile).toBeUndefined();
		expect(
			normalizeRangeCreateInput({
				...input,
				mode: 'FORCE',
				forceConfirmed: true,
				collectionProfile: 'LIST_WITH_DETAILS'
			}).collectionProfile
		).toBe('LIST_WITH_DETAILS');
		expect(() =>
			normalizeRangePreviewInput({ ...input, collectionProfile: 'LIST_WITH_DETAILS' })
		).toThrow(RangeInputError);
		expect(() =>
			normalizeRangePreviewInput({ ...input, collectionProfile: 'FUTURE' as never })
		).toThrow(RangeInputError);
		expect(() =>
			normalizeRangePreviewInput({ ...input, collectionProfile: null as never })
		).toThrow(RangeInputError);
	});
	it('normalizes group order and equivalent minute notation without changing original input', () => {
		const before = structuredClone(selection);
		expect(normalizeRangeSelection(selection)).toEqual(
			normalizeRangeSelection({
				...selection,
				expectedGroups: [...selection.expectedGroups].reverse(),
				windowStart: '2026-09-09T15:00:00Z'
			})
		);
		expect(selection).toEqual(before);
	});
	it('accepts the exact 31-day duration and the UTC edge of the supported KST year', () => {
		expect(() =>
			normalizeRangeSelection({
				...selection,
				windowStart: '1999-12-31T15:00:00Z',
				windowEndExclusive: '2000-01-01T15:00:00Z'
			})
		).not.toThrow();
		expect(() =>
			normalizeRangeSelection({
				...selection,
				windowStart: '2026-01-01T00:00:00Z',
				windowEndExclusive: '2026-02-01T00:00:00Z'
			})
		).not.toThrow();
	});
	it.each([
		['2026-09-09T15:00:01Z', selection.windowEndExclusive],
		['2026-09-09T15:00:00.000000001Z', selection.windowEndExclusive],
		['2026-09-09T15:00:00+00:00', selection.windowEndExclusive],
		['2026-02-30T00:00:00Z', selection.windowEndExclusive],
		[selection.windowEndExclusive, selection.windowEndExclusive],
		[selection.windowEndExclusive, selection.windowStart],
		['2026-01-01T00:00:00Z', '2026-02-01T00:01:00Z'],
		['1999-12-31T14:59:00Z', '2000-01-01T00:00:00Z'],
		['9998-12-31T14:00:00Z', '9998-12-31T15:00:00Z']
	])(
		'rejects unrepresentable, reversed or excessive range %s / %s',
		(windowStart, windowEndExclusive) => {
			expect(() =>
				normalizeRangeSelection({ ...selection, windowStart, windowEndExclusive })
			).toThrow(RangeInputError);
		}
	);
	it('uses an explicit server clock only when available without guessing it from browser timezone', () => {
		expect(() =>
			normalizeRangeSelection(selection, '2026-09-10T15:00:00.000000001Z')
		).not.toThrow();
		expect(() => normalizeRangeSelection(selection, '2026-09-10T14:59:59.999999999Z')).toThrow(
			RangeInputError
		);
	});
	it('preserves nanosecond distinction in timestamps and rejects a tenth fractional digit', () => {
		expect(
			rangeInstantNanos('2026-09-10T00:00:00.123456789Z') -
				rangeInstantNanos('2026-09-10T00:00:00.123456788Z')
		).toBe(1n);
		expect(() => rangeInstantNanos('2026-09-10T00:00:00.1234567890Z')).toThrow(RangeInputError);
	});
	it('rejects duplicate, empty and unsupported group selections', () => {
		expect(() =>
			normalizeRangeGroups([selection.expectedGroups[0], selection.expectedGroups[0]])
		).toThrow(RangeInputError);
		expect(() => normalizeRangeGroups([])).toThrow(RangeInputError);
		expect(() =>
			normalizeRangeGroups([{ ...selection.expectedGroups[0], queryType: 'BID_NOTICE' } as never])
		).toThrow(RangeInputError);
	});
	it.each([0, 1001, 1.5, NaN])('rejects page size %s', (pageSize) => {
		expect(() => normalizeRangePreviewInput({ ...input, pageSize })).toThrow(RangeInputError);
	});
	it('strips unapproved fields and preserves expired preview for same-body idempotent recovery', () => {
		const result = normalizeRangeCreateInput({
			...input,
			actor: 'untrusted',
			internalKey: 'not-sent'
		} as RangeCreateInput);
		expect(result.reason).toBe('확인 필요');
		expect(result.preview).toEqual(input.preview);
		expect(result).not.toHaveProperty('actor');
		expect(result).not.toHaveProperty('internalKey');
		expect(normalizeRangePreviewInput(input)).toEqual({
			selection: normalizeRangeSelection(selection),
			mode: 'MISSING_ONLY',
			pageSize: 1000
		});
	});
	it.each([
		{ reason: '' },
		{ reason: ' '.repeat(10) },
		{ reason: 'a'.repeat(501) },
		{ forceConfirmed: true },
		{ mode: 'FORCE', forceConfirmed: false },
		{ mode: 'NEW' }
	])('rejects invalid create body %j', (change) => {
		expect(() => normalizeRangeCreateInput({ ...input, ...change } as RangeCreateInput)).toThrow(
			RangeInputError
		);
	});
	it('allows FORCE only with explicit confirmation', () => {
		expect(
			normalizeRangeCreateInput({ ...input, mode: 'FORCE', forceConfirmed: true }).forceConfirmed
		).toBe(true);
	});
	it.each(['12345678-1234-1234-1234-123456789ABC', 'key', '', '../key'])(
		'rejects noncanonical recovery key %s',
		(key) => {
			expect(isRangeRequestKey(key)).toBe(false);
		}
	);
	it('accepts exact bigint IDs without numeric conversion and rejects unsafe representations', () => {
		expect(isRangeId('9223372036854775807')).toBe(true);
		for (const value of ['9223372036854775808', '01', '0', '-1', '1e3', 1])
			expect(isRangeId(value)).toBe(false);
	});
});
