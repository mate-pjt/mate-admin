import { describe, expect, it } from 'vitest';
import { paginateItems, parsePageIndex } from './paginate';

describe('parsePageIndex', () => {
	it.each([
		[null, 0],
		['', 0],
		['-1', 0],
		['abc', 0],
		['2', 2]
	])('parses %s as %s', (value, expected) => {
		expect(parsePageIndex(value)).toBe(expected);
	});
});

describe('paginateItems', () => {
	it('returns the requested page with stable metadata', () => {
		const result = paginateItems(
			Array.from({ length: 45 }, (_, index) => index + 1),
			1
		);

		expect(result).toEqual({
			items: Array.from({ length: 20 }, (_, index) => index + 21),
			page: 1,
			size: 20,
			totalElements: 45,
			totalPages: 3
		});
	});

	it('keeps page one visible for an empty result', () => {
		expect(paginateItems([], 4)).toEqual({
			items: [],
			page: 0,
			size: 20,
			totalElements: 0,
			totalPages: 1
		});
	});

	it('recovers an out-of-range page to the last available page', () => {
		const result = paginateItems([1, 2, 3], 9, 2);

		expect(result).toMatchObject({ items: [3], page: 1, totalPages: 2 });
	});
});
