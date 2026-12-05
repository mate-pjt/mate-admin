const loginErrorMessages: Record<string, string> = {
	ADMIN_ACCESS_DENIED: '관리자로 등록된 계정이 아닙니다. 최고 관리자에게 계정 추가를 요청해주세요.',
	OAUTH_AUTHORIZATION_DECLINED: 'Google 로그인을 취소했습니다. 다시 시도해주세요.',
	OAUTH_REQUEST_EXPIRED: '로그인 요청 시간이 지났습니다. 다시 시도해주세요.',
	OAUTH_REQUEST_INVALID: '로그인 요청이 올바르지 않습니다. 다시 시도해주세요.',
	OAUTH_PROVIDER_UNAVAILABLE: 'Google 로그인에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.',
	OAUTH_CALLBACK_FAILED: 'Google 로그인을 마치지 못했습니다. 다시 시도해주세요.',
	SOCIAL_SIGNUP_VERIFIED_EMAIL_REQUIRED: '이메일 인증을 마친 Google 계정으로 로그인해주세요.'
};

/**
 * Backend가 로그인 실패 후 `/login?error=<CODE>`로 돌려보낸 코드를 화면 문구로 바꾼다.
 * 모르는 코드는 일반 실패 문구로, 코드가 없으면 null로 돌려 문구를 띄우지 않는다.
 */
export function loginErrorMessage(code: string | null): string | null {
	if (!code) return null;
	// 주소창에서 온 값이므로 `toString` 같은 기본 속성 이름이 문구로 잡히지 않게 직접 가진 키만 본다.
	return Object.hasOwn(loginErrorMessages, code)
		? loginErrorMessages[code]
		: '로그인하지 못했습니다. 다시 시도해주세요.';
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
