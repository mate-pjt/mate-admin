import { describe, expect, it } from 'vitest';
import { RangeInputError } from './range-collection-error';
import {
	parseRangeEntry,
	parseRangeEntryPage,
	rangeEntryIdentity,
	serializeRangeEntryQuery
} from './range-collection-entry-query';

const registered = 'GET_BID_PBLANC_LIST_INFO_CNSTWK/REGISTERED_AT';
const changed = 'GET_BID_PBLANC_LIST_INFO_CNSTWK/CHANGED_AT';
const key = '12345678-1234-1234-1234-123456789abc';
function params() {
	return new URLSearchParams({
		from: '2026-09-09T15:00:00Z',
		to: '2026-09-09T15:30:00Z',
		groups: registered
	});
}
describe('range entry URL', () => {
	it('keeps blank entry and page defaults separate', () => {
		expect(parseRangeEntry(new URLSearchParams())).toEqual({ kind: 'blank' });
		expect(parseRangeEntryPage(new URLSearchParams())).toEqual({ page: 0, size: 20 });
	});
	it('round trips the public group token encoding without sensitive fields', () => {
		const entry = parseRangeEntry(params());
		const result = serializeRangeEntryQuery({ page: 2, size: 50 }, entry);
		expect(result.get('groups')).toBe(registered);
		expect(result.toString()).toContain('%2FREGISTERED_AT');
		expect(parseRangeEntry(result)).toEqual(entry);
		expect(parseRangeEntryPage(result)).toEqual({ page: 2, size: 50 });
	});
	it('normalizes equivalent zero fractions and group order to one context identity', () => {
		const a = params();
		a.set('groups', `${registered},${changed}`);
		const b = params();
		b.set('groups', `${changed},${registered}`);
		b.set('from', '2026-09-09T15:00:00.000000000Z');
		b.set('page', '2');
		expect(rangeEntryIdentity(parseRangeEntry(a))).toBe(rangeEntryIdentity(parseRangeEntry(b)));
	});
	it('preserves a 93-day or future entry rather than clipping it', () => {
		const value = params();
		value.set('to', '2026-12-11T15:00:00Z');
		const result = parseRangeEntry(value);
		expect(result.kind).toBe('selection');
		if (result.kind === 'selection')
			expect(result.selection.windowEndExclusive).toBe('2026-12-11T15:00:00Z');
	});
	it.each(['from', 'to', 'groups'])('rejects missing %s', (key) => {
		const value = params();
		value.delete(key);
		expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
	});
	it.each(['reason', 'preview', 'mode', 'forceConfirmed', 'actor', 'unknown'])(
		'rejects unauthorized query %s',
		(field) => {
			const value = params();
			value.set(field, 'value');
			expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
		}
	);
	it.each(['from', 'to', 'groups', 'page', 'size', 'recoveryKey'])(
		'rejects duplicate query %s',
		(field) => {
			const value = params();
			value.append(field, 'one');
			value.append(field, 'two');
			expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
		}
	);
	it.each([
		`${registered},${registered}`,
		'',
		`${registered},`,
		'FUTURE/REGISTERED_AT',
		`${registered}/extra`
	])('rejects malformed groups %s', (groups) => {
		const value = params();
		value.set('groups', groups);
		expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
	});
	it.each([
		'1999-12-31T14:59:00Z',
		'9998-12-31T15:00:00Z',
		'10000-01-01T00:00:00Z',
		'2026-09-09T15:00:01Z',
		'2026-02-30T00:00:00Z'
	])('rejects unsupported or malformed time %s before Date input conversion', (from) => {
		const value = params();
		value.set('from', from);
		expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
	});
	it('supports the KST 2000 lower edge and rejects reverse intervals', () => {
		const value = params();
		value.set('from', '1999-12-31T15:00:00Z');
		value.set('to', '1999-12-31T15:01:00Z');
		expect(parseRangeEntry(value).kind).toBe('selection');
		value.set('to', '1999-12-31T15:00:00Z');
		expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
	});
	it('allows UUID-only recovery but never combines it with a selection', () => {
		expect(parseRangeEntry(new URLSearchParams({ recoveryKey: key }))).toEqual({
			kind: 'recovery',
			requestKey: key
		});
		const value = params();
		value.set('recoveryKey', key);
		expect(() => parseRangeEntry(value)).toThrow(RangeInputError);
	});
	it('an invalid page does not discard an independently valid entry context', () => {
		const value = params();
		value.set('page', 'bad');
		expect(parseRangeEntry(value).kind).toBe('selection');
		expect(() => parseRangeEntryPage(value)).toThrow(RangeInputError);
	});
});
