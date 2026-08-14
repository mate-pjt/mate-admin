import { describe, expect, it } from 'vitest';
import { parseCollectionRunListQuery, parseProcessingJobListQuery } from './collection-run-query';

describe('collection run URL query', () => {
	it('parses valid list filters', () => {
		const query = parseCollectionRunListQuery(
			new URLSearchParams({ page: '3', status: 'PARTIALLY_FAILED' })
		);

		expect(query).toEqual({ page: 3, status: 'PARTIALLY_FAILED' });
	});

	it('falls back safely for invalid list filters', () => {
		const query = parseCollectionRunListQuery(
			new URLSearchParams({ page: '-2', status: 'UNKNOWN' })
		);

		expect(query).toEqual({ page: 0, status: undefined });
	});

	it('keeps job pagination separate from the collection run list', () => {
		const query = parseProcessingJobListQuery(
			new URLSearchParams({ jobPage: '2', jobStatus: 'RETRY_WAIT', page: '9' })
		);

		expect(query).toEqual({ page: 2, status: 'RETRY_WAIT' });
	});
});
