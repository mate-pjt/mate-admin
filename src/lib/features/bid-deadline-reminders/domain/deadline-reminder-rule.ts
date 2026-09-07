export type ReminderUnit = 'DAY' | 'HOUR' | 'MINUTE';

export interface ReminderInterval {
	value: number;
	unit: ReminderUnit;
}

export interface DeadlineReminderRule extends ReminderInterval {
	id: number;
	offsetMinutes: number;
	effectiveFrom: string;
	revision: number;
	createdAt: string;
	updatedAt: string;
}

export type IntervalValidation =
	| { valid: true; interval: ReminderInterval; offsetMinutes: number }
	| { valid: false; reason: 'invalid-interval' | 'duplicate'; message: string };

const MINUTES: Record<ReminderUnit, number> = { DAY: 1440, HOUR: 60, MINUTE: 1 };
const MAX_MINUTES = 2147483647;

/** Backend가 허용하는 일·시간·분 단위인지 확인해 알 수 없는 단위의 환산을 막는다. */
export function isReminderUnit(value: unknown): value is ReminderUnit {
	return value === 'DAY' || value === 'HOUR' || value === 'MINUTE';
}

/** 규칙 번호와 조회 버전은 양의 안전 정수만 사용해 반올림된 값의 재전송을 막는다. */
export function isSafeRuleNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

/**
 * 입력한 일·시간·분을 양의 정수 분으로 환산한다. 소수·지수 표기와 Int32 초과는 거절한다.
 * @param value 입력창 문자열 또는 API에 보낼 숫자
 * @param unit 선택한 일·시간·분 단위
 * @param rules 현재 조회한 활성 규칙. 같은 환산 분이 있으면 중복으로 판단한다.
 * @param editingId 수정 중인 자기 규칙 번호. 자기 자신은 중복 비교에서 제외한다.
 * @returns 저장 가능한 값과 환산 분 또는 입력창에 표시할 오류. 서버가 최종 중복을 판단한다.
 */
export function validateReminderInterval(
	value: unknown,
	unit: unknown,
	rules: readonly DeadlineReminderRule[] = [],
	editingId?: number
): IntervalValidation {
	const parsed =
		typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;
	if (
		!isSafeRuleNumber(parsed) ||
		!isReminderUnit(unit) ||
		parsed > Math.floor(MAX_MINUTES / MINUTES[unit])
	) {
		return {
			valid: false,
			reason: 'invalid-interval',
			message: '간격은 양의 정수로 입력하고, 분으로 환산한 값은 2,147,483,647 이하여야 합니다.'
		};
	}
	const offsetMinutes = parsed * MINUTES[unit];
	if (rules.some((rule) => rule.id !== editingId && rule.offsetMinutes === offsetMinutes)) {
		return { valid: false, reason: 'duplicate', message: '같은 간격의 알림 규칙이 이미 있습니다.' };
	}
	return { valid: true, interval: { value: parsed, unit }, offsetMinutes };
}
