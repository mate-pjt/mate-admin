const DEFAULT_API_BASE_PATH = '/api';

export function normalizeApiBasePath(value: string | undefined): string {
	const trimmed = value?.trim();

	if (!trimmed) {
		return DEFAULT_API_BASE_PATH;
	}

	const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
	return withLeadingSlash.replace(/\/+$/, '') || DEFAULT_API_BASE_PATH;
}
