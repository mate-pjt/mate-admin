import { ApiError } from '$lib/api/api-error';

/** Backend가 저장한 웹 버전 한 쌍이다. 값이 null이면 아직 정하지 않은 것이다. */
export interface WebAppVersion {
	latestVersion: string | null;
	minimumVersion: string | null;
}

/** 잘못된 서버 응답을 저장된 값처럼 보여 주지 않도록 안전한 응답 오류를 만든다. */
export function invalidWebAppVersionResponse(): ApiError {
	return new ApiError(
		'웹 버전 응답을 확인할 수 없습니다. 다시 불러와 주세요.',
		200,
		'INVALID_APP_VERSION_RESPONSE'
	);
}

/** 문자열 또는 null만 받아들인다. Backend는 미설정도 null로 꼭 내려 주므로 빠진 필드도 응답 오류로 거절한다. */
function versionOrNull(value: unknown): string | null {
	if (value === null) return null;
	if (typeof value === 'string') return value;
	throw invalidWebAppVersionResponse();
}

/**
 * Backend 응답에서 최신·최소 지원 버전만 꺼낸다. 형식 검사는 Backend가 저장할 때 이미 했으므로 다시 하지 않는다.
 * @param value 공통 응답의 data
 * @returns 화면에 보여 줄 버전 한 쌍. 객체가 아니거나 값이 문자열·null이 아니거나 필드가 빠지면 오류
 */
export function parseWebAppVersion(value: unknown): WebAppVersion {
	if (!value || typeof value !== 'object' || Array.isArray(value))
		throw invalidWebAppVersionResponse();
	const dto = value as Record<string, unknown>;
	return {
		latestVersion: versionOrNull(dto.latestVersion),
		minimumVersion: versionOrNull(dto.minimumVersion)
	};
}

/**
 * 입력창 값을 저장 요청 값으로 바꾼다. 앞뒤 공백은 지우고 빈 칸은 미설정(null)으로 보낸다.
 * 형식과 최소·최신 순서는 Backend가 판단한다(APV001·APV002).
 */
export function toWebAppVersionInput(latest: string, minimum: string): WebAppVersion {
	return {
		latestVersion: latest.trim() || null,
		minimumVersion: minimum.trim() || null
	};
}

/**
 * 저장 실패가 저장 여부를 알 수 없는 경우(통신 오류, 408, 5xx)인지 판단한다.
 * 이때만 현재 값을 다시 불러오게 하고, 입력 오류(4xx)에서는 고치려던 입력을 지키기 위해 다시 불러오기를 권하지 않는다.
 */
export function isWebAppVersionSaveOutcomeUnknown(error: unknown): boolean {
	return !(
		error instanceof ApiError &&
		error.status >= 400 &&
		error.status < 500 &&
		error.status !== 408
	);
}

/**
 * 조회·저장 실패를 운영자가 조치할 수 있는 문장으로 바꾼다.
 * @param error 통신 또는 응답 오류
 * @param operation 조회인지 저장인지. 조회의 거절은 입력 탓이 아니므로 불러오기 실패로 안내하고,
 *   저장의 통신·서버 오류는 저장 여부를 알 수 없다고 안내한다.
 * @returns 화면에 보여 줄 안내 문장
 */
export function describeWebAppVersionFailure(error: unknown, operation: 'read' | 'save'): string {
	if (error instanceof ApiError) {
		if (error.status === 401) return '세션이 만료되었습니다. 다시 로그인해 주세요.';
		if (error.status === 403)
			return operation === 'read'
				? '웹 버전을 볼 권한이 없습니다.'
				: '웹 버전을 바꿀 권한이 없습니다.';
		if (operation === 'read') return '웹 버전을 불러오지 못했습니다. 잠시 뒤 다시 불러와 주세요.';
		if (error.code === 'APV001')
			return '버전은 숫자 1~3마디(예: 1.2.0)로 입력해 주세요. 저장하지 않았습니다.';
		if (error.code === 'APV002')
			return '최소 지원 버전은 최신 버전보다 높을 수 없습니다. 저장하지 않았습니다.';
		if (error.status >= 400 && error.status < 500 && error.status !== 408)
			return '요청이 거절되었습니다. 입력을 확인해 주세요.';
	}
	return operation === 'save'
		? '저장되었는지 확인할 수 없습니다. 다시 저장하기 전에 현재 값을 다시 불러와 주세요.'
		: '웹 버전을 불러오지 못했습니다. 잠시 뒤 다시 불러와 주세요.';
}
