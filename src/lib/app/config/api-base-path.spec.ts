import { describe, expect, it } from 'vitest';
import { normalizeApiBasePath } from './api-base-path';

describe('normalizeApiBasePath', () => {
	it.each([
		[undefined, '/api'],
		['', '/api'],
		['api', '/api'],
		['/api/', '/api'],
		[' /internal/api/ ', '/internal/api']
	])('normalizes %s to %s', (value, expected) => {
		expect(normalizeApiBasePath(value)).toBe(expected);
	});
});
