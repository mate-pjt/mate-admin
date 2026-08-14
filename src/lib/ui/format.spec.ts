import { describe, expect, it } from 'vitest';
import { formatEffectiveDateTime } from './format';

describe('formatEffectiveDateTime', () => {
	it('shows date-only validity without inventing a UTC-derived time', () => {
		expect(formatEffectiveDateTime('2026-07-29')).toBe('2026. 07. 29.');
	});

	it('keeps time information when the API supplies a timestamp', () => {
		expect(formatEffectiveDateTime('2026-07-29T00:00:00Z')).toBe('2026. 07. 29. 09:00');
	});
});
