import { ApiError } from '$lib/api/api-error';

const loginErrorMessages: Record<string, string> = {
	ADMIN_LOGIN_FAILED:
		'아이디 또는 비밀번호가 맞지 않습니다. 여러 번 틀리면 잠시 로그인이 제한됩니다.',
	ADMIN_TEMPORARY_PASSWORD_EXPIRED:
		'임시 비밀번호가 만료되었습니다. 최고 관리자에게 다시 요청해주세요.',
	INVALID_REQUEST_ORIGIN: '관리자 화면 주소에서만 로그인할 수 있습니다.'
};

/** 새 비밀번호 규칙 안내. 실제 판단은 Backend가 하고 어긴 규칙을 오류 문구로 알려 준다. */
export const passwordRuleHint =
	'12자 이상 64자 이하로 정해주세요. 대문자·특수문자는 없어도 됩니다. 이메일 아이디가 들어가거나 앞뒤에 공백이 있으면 안 됩니다.';

/**
 * 로그인·첫 비밀번호 설정 실패를 화면 문구로 바꾼다.
 * 너무 많이 틀려 막혔으면(429) Backend가 알려 준 대기 시간을 분 단위로 올려 안내하고,
 * 새 비밀번호 규칙 위반은 Backend가 어긴 규칙을 담아 보낸 문구를 그대로 보여 준다. 모르는 오류는 일반 문구다.
 */
export function loginErrorMessage(error: unknown): string {
	if (!(error instanceof ApiError) || !error.code)
		return '로그인하지 못했습니다. 다시 시도해주세요.';
	if (error.code === 'ADMIN_LOGIN_RATE_LIMITED') {
		const minutes = Math.max(1, Math.ceil((error.retryAfterSeconds ?? 60) / 60));
		return `로그인 시도가 너무 많습니다. ${minutes}분 뒤에 다시 시도해주세요.`;
	}
	if (error.code === 'ADMIN_PASSWORD_POLICY_VIOLATION') return error.message;
	// Backend 코드가 `toString` 같은 기본 속성 이름이어도 문구로 잡히지 않게 직접 가진 키만 본다.
	return Object.hasOwn(loginErrorMessages, error.code)
		? loginErrorMessages[error.code]
		: '로그인하지 못했습니다. 다시 시도해주세요.';
}

/**
 * 내 비밀번호 변경 실패를 화면 문구로 바꾼다.
 * 지금 비밀번호가 틀렸거나 새 비밀번호가 규칙에 맞지 않으면 Backend 문구(어긴 규칙 포함)를 그대로 보여 주고,
 * 실패가 쌓여 잠겼으면(429) 로그인과 같은 대기 시간 안내를, 세션이 끝났으면(401) 다시 로그인하라는 안내를 쓴다.
 * 그 밖의 오류는 일반 문구다.
 */
export function passwordChangeErrorMessage(error: unknown): string {
	if (!(error instanceof ApiError)) return '비밀번호를 바꾸지 못했습니다. 다시 시도해주세요.';
	if (
		error.code === 'ADMIN_CURRENT_PASSWORD_MISMATCH' ||
		error.code === 'ADMIN_PASSWORD_POLICY_VIOLATION'
	)
		return error.message;
	if (error.code === 'ADMIN_LOGIN_RATE_LIMITED') return loginErrorMessage(error);
	if (error.status === 401) return '로그인이 끝났습니다. 다시 로그인한 뒤 비밀번호를 바꿔주세요.';
	return '비밀번호를 바꾸지 못했습니다. 다시 시도해주세요.';
}

/**
 * 로그인 뒤 돌아갈 주소를 같은 출처의 절대 경로로만 받는다.
 * 외부 주소, `//`·`/\`로 시작하는 주소, 로그인 화면 자체는 첫 화면(`/`)으로 바꾼다.
 * `/.//evil.example`처럼 경로 정리 뒤에 `//`로 시작하게 되는 값과 URL로 읽을 수 없는 값도 첫 화면으로 바꾼다.
 */
export function safeReturnTo(value: string | null): string {
	if (!value?.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
	const origin = 'http://admin.invalid';
	let url: URL;
	try {
		url = new URL(value, origin);
	} catch {
		return '/';
	}
	// 정리된 경로가 `//`로 시작하면 브라우저가 다른 호스트 주소로 읽으므로 받지 않는다.
	if (url.origin !== origin || url.pathname.startsWith('//') || url.pathname === '/login')
		return '/';
	return `${url.pathname}${url.search}${url.hash}`;
}
