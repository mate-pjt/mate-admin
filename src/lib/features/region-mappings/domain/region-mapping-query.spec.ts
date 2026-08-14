import { describe, expect, it } from 'vitest';
import { parseRegionMappingQuery } from './region-mapping-query';

describe('parseRegionMappingQuery', () => {
	it('uses the dataset overview as the default view', () => {
		expect(parseRegionMappingQuery(new URLSearchParams())).toEqual({
			view: 'OVERVIEW',
			page: 0
		});
	});

	it('accepts known views and a strict zero-based page', () => {
		expect(parseRegionMappingQuery(new URLSearchParams({ view: 'VERSIONS', page: '12' }))).toEqual({
			view: 'VERSIONS',
			page: 12
		});
	});

	it('rejects unknown views and partially numeric pages', () => {
		expect(
			parseRegionMappingQuery(new URLSearchParams({ view: 'DELETED', page: '2junk' }))
		).toEqual({
			view: 'OVERVIEW',
			page: 0
		});
	});
});
