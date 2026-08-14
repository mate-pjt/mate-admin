export const DEFAULT_PAGE_SIZE = 20;

export interface PaginationResult<T> {
	items: T[];
	page: number;
	size: number;
	totalElements: number;
	totalPages: number;
}

export function parsePageIndex(value: string | null): number {
	if (value === null || !/^\d+$/.test(value)) return 0;
	return Number(value);
}

export function paginateItems<T>(
	items: readonly T[],
	requestedPage: number,
	size = DEFAULT_PAGE_SIZE
): PaginationResult<T> {
	const safeSize = Number.isInteger(size) && size > 0 ? size : DEFAULT_PAGE_SIZE;
	const totalElements = items.length;
	const totalPages = Math.max(Math.ceil(totalElements / safeSize), 1);
	const page = Math.min(Math.max(requestedPage, 0), totalPages - 1);
	const start = page * safeSize;

	return {
		items: items.slice(start, start + safeSize),
		page,
		size: safeSize,
		totalElements,
		totalPages
	};
}
