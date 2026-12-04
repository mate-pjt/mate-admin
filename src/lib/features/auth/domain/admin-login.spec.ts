import { describe, expect, it } from 'vitest';
import { loginErrorMessage, safeReturnTo } from './admin-login';

describe('login return path', () => {
	it.each([
		['/collection-runs?page=2', '/collection-runs?page=2'],
		['/admin-access', '/admin-access'],
		[null, '/'],
		['', '/'],
		['collection-runs', '/'],
		['https://evil.example/', '/'],
		['//evil.example/path', '/'],
		['/\\evil.example', '/'],
		['/.//evil.example', '/'],
		['/./\\evil.example', '/'],
		['/a/..//evil.example', '/'],
		['/login?returnTo=/admin-access', '/']
	])('%j -> %s', (value, expected) => {
		expect(safeReturnTo(value)).toBe(expected);
	});
});

describe('login error message', () => {
	it('shows nothing without an error code', () => {
		expect(loginErrorMessage(null)).toBeNull();
	});

	it('explains a non-admin account', () => {
		expect(loginErrorMessage('ADMIN_ACCESS_DENIED')).toContain('관리자로 등록된 계정이 아닙니다');
	});

	it('maps each known code to its own message', () => {
		const codes = [
			'OAUTH_AUTHORIZATION_DECLINED',
			'OAUTH_REQUEST_EXPIRED',
			'OAUTH_REQUEST_INVALID',
			'OAUTH_PROVIDER_UNAVAILABLE',
			'OAUTH_CALLBACK_FAILED',
			'SOCIAL_SIGNUP_VERIFIED_EMAIL_REQUIRED'
		];
		const messages = new Set(codes.map(loginErrorMessage));
		expect(messages.size).toBe(codes.length);
		expect(messages).not.toContain(loginErrorMessage('UNKNOWN'));
	});

	it('falls back to a generic message for an unknown code', () => {
		expect(loginErrorMessage('SOMETHING_ELSE')).toBe('로그인하지 못했습니다. 다시 시도해주세요.');
	});

	it.each(['toString', 'constructor', '__proto__'])(
		'treats built-in property name %s as an unknown code',
		(code) => {
			expect(loginErrorMessage(code)).toBe('로그인하지 못했습니다. 다시 시도해주세요.');
		}
	);
});
