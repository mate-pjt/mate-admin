import { ApiError } from '$lib/api/api-error';

export interface ReminderFailure {
	kind:
		| 'invalid-interval'
		| 'duplicate'
		| 'not-found'
		| 'conflict'
		| 'unauthenticated'
		| 'forbidden'
		| 'invalid-response'
		| 'unknown-outcome'
		| 'unavailable'
		| 'invalid-target'
		| 'rejected';
	message: string;
}

/**
 * 실패를 간격 오류·중복·동시 변경 등 사용자가 조치할 수 있는 의미로 바꾼다.
 * @param error 통신 또는 규칙 검증 오류
 * @param operation 실패한 요청이 조회인지 변경인지. 변경의 네트워크·서버·응답 오류는 저장 여부 불명으로 안내한다.
 * @returns 화면에 표시할 안전한 설명. 어떤 오류도 변경 요청의 자동 재전송을 허용하지 않는다.
 */
export function describeReminderFailure(
	error: unknown,
	operation: 'read' | 'mutation'
): ReminderFailure {
	if (error instanceof ApiError) {
		if (error.status === 401)
			return { kind: 'unauthenticated', message: '세션이 만료되었습니다. 다시 로그인해 주세요.' };
		if (error.status === 403)
			return { kind: 'forbidden', message: '알림 규칙을 처리할 권한이 없습니다.' };
		if (
			(error.status === 400 && error.code === 'BDR001') ||
			error.code === 'LOCAL_INVALID_INTERVAL'
		)
			return {
				kind: 'invalid-interval',
				message: '간격은 양의 정수이며 분으로 환산한 값이 허용 범위 안에 있어야 합니다.'
			};
		if (
			(error.status === 409 && error.code === 'BDR003') ||
			error.code === 'LOCAL_DUPLICATE_INTERVAL'
		)
			return { kind: 'duplicate', message: '같은 간격의 알림 규칙이 이미 있습니다.' };
		if (error.status === 404 && error.code === 'BDR002')
			return {
				kind: 'not-found',
				message: '규칙이 삭제되었거나 존재하지 않습니다. 최신 목록을 확인해 주세요.'
			};
		if (error.status === 409 && error.code === 'BDR004')
			return {
				kind: 'conflict',
				message: '다른 관리자가 규칙을 변경했습니다. 최신 목록을 확인한 뒤 다시 결정해 주세요.'
			};
		if (error.code === 'LOCAL_INVALID_RULE_TARGET')
			return {
				kind: 'invalid-target',
				message: '규칙 번호 또는 버전을 확인할 수 없습니다. 목록을 다시 조회해 주세요.'
			};
		// 408은 서버가 변경을 저장했는지 알 수 없으므로 일반 입력 거절로 단정하지 않는다.
		if (error.status >= 400 && error.status < 500 && error.status !== 408)
			return {
				kind: 'rejected',
				message: '요청이 거절되었습니다. 입력과 최신 목록을 확인해 주세요.'
			};
		if (
			operation === 'read' &&
			(error.code === 'INVALID_REMINDER_RESPONSE' || (error.status >= 200 && error.status < 300))
		)
			return {
				kind: 'invalid-response',
				message: '알림 규칙 응답을 확인할 수 없습니다. 목록을 다시 조회해 주세요.'
			};
	}
	return operation === 'mutation'
		? {
				kind: 'unknown-outcome',
				message:
					'변경이 저장되었는지 확인할 수 없습니다. 다시 제출하기 전에 최신 목록을 확인해 주세요.'
			}
		: {
				kind: 'unavailable',
				message: '알림 규칙을 불러오지 못했습니다. 목록 조회를 다시 시도해 주세요.'
			};
}
