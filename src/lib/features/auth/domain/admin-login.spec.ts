import { describe, expect, it } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import { loginErrorMessage, passwordChangeErrorMessage, safeReturnTo } from './admin-login';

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
	const apiError = (code: string, message = 'server message', retryAfterSeconds?: number) =>
		new ApiError(message, 400, code, undefined, retryAfterSeconds);

	it('uses one message for every wrong id or password case', () => {
		expect(loginErrorMessage(apiError('ADMIN_LOGIN_FAILED'))).toBe(
			'아이디 또는 비밀번호가 맞지 않습니다. 여러 번 틀리면 잠시 로그인이 제한됩니다.'
		);
	});

	it('asks for a new temporary password when it expired', () => {
		expect(loginErrorMessage(apiError('ADMIN_TEMPORARY_PASSWORD_EXPIRED'))).toBe(
			'임시 비밀번호가 만료되었습니다. 최고 관리자에게 다시 요청해주세요.'
		);
	});

	it.each([
		[540, '9분'],
		[61, '2분'],
		[5, '1분'],
		[undefined, '1분']
	])('rounds the rate-limit wait of %s seconds up to %s', (seconds, minutes) => {
		expect(loginErrorMessage(apiError('ADMIN_LOGIN_RATE_LIMITED', 'x', seconds))).toBe(
			`로그인 시도가 너무 많습니다. ${minutes} 뒤에 다시 시도해주세요.`
		);
	});

	it('shows the broken password rule that the server sent', () => {
		const message = '새 비밀번호가 규칙에 맞지 않습니다. 12자 이상이어야 합니다.';
		expect(loginErrorMessage(apiError('ADMIN_PASSWORD_POLICY_VIOLATION', message))).toBe(message);
	});

	it.each(['SOMETHING_ELSE', 'toString', 'constructor', '__proto__'])(
		'falls back to a generic message for unknown code %s',
		(code) => {
			expect(loginErrorMessage(apiError(code))).toBe('로그인하지 못했습니다. 다시 시도해주세요.');
		}
	);

	it('falls back to a generic message for a network error', () => {
		expect(loginErrorMessage(new TypeError('Failed to fetch'))).toBe(
			'로그인하지 못했습니다. 다시 시도해주세요.'
		);
	});
});

describe('password change error message', () => {
	it.each(['ADMIN_CURRENT_PASSWORD_MISMATCH', 'ADMIN_PASSWORD_POLICY_VIOLATION'])(
		'shows the server message for %s',
		(code) => {
			expect(passwordChangeErrorMessage(new ApiError('서버 문구', 400, code))).toBe('서버 문구');
		}
	);

	it('uses the login wait message while the account is locked', () => {
		expect(
			passwordChangeErrorMessage(new ApiError('x', 429, 'ADMIN_LOGIN_RATE_LIMITED', undefined, 600))
		).toBe('로그인 시도가 너무 많습니다. 10분 뒤에 다시 시도해주세요.');
	});

	it('asks to log in again when the session has ended', () => {
		expect(passwordChangeErrorMessage(new ApiError('x', 401, 'C004'))).toBe(
			'로그인이 끝났습니다. 다시 로그인한 뒤 비밀번호를 바꿔주세요.'
		);
	});

	it.each([new ApiError('x', 500, 'C001'), new TypeError('Failed to fetch')])(
		'falls back to a generic message for %s',
		(error) => {
			expect(passwordChangeErrorMessage(error)).toBe(
				'비밀번호를 바꾸지 못했습니다. 다시 시도해주세요.'
			);
		}
	);
});
