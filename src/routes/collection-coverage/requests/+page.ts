import {
	parseRangeEntry,
	parseRangeEntryPage,
	type RangeEntry
} from '$lib/features/range-collections/domain/range-collection-entry-query';
import {
	toRangeError,
	type RangeError
} from '$lib/features/range-collections/domain/range-collection-error';
import type { RangePageQuery } from '$lib/features/range-collections/domain/range-collection';
import type { PageLoad } from './$types';

/** URL의 입력 context와 목록 페이지를 독립 검증한다. 입력 전달이 미리보기·접수를 실행하지 않는다. */
export const load: PageLoad = ({ url }) => {
	let entry: RangeEntry | null = null;
	let entryError: RangeError | null = null;
	let query: RangePageQuery | null = null;
	let queryError: RangeError | null = null;
	try {
		entry = parseRangeEntry(url.searchParams);
	} catch (error) {
		entryError = toRangeError(error, 'read');
	}
	try {
		query = parseRangeEntryPage(url.searchParams);
	} catch (error) {
		queryError = toRangeError(error, 'read');
	}
	return { entry, entryError, query, queryError };
};
