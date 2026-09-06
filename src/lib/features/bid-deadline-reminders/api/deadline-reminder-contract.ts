import { ApiError } from '$lib/api/api-error';
import {
	isSafeRuleNumber,
	validateReminderInterval,
	type DeadlineReminderRule
} from '../domain/deadline-reminder-rule';

/** 잘못된 서버 값을 저장된 규칙으로 사용하지 못하도록 안전한 응답 오류를 만든다. */
export function invalidReminderResponse(): ApiError {
	return new ApiError(
		'알림 규칙 응답을 확인할 수 없습니다. 최신 목록을 다시 확인해 주세요.',
		200,
		'INVALID_REMINDER_RESPONSE'
	);
}

/**
 * 시간대가 있는 실제 날짜·시각인지 확인한다. 날짜 자동 보정(2월 30일 등)을 허용하지 않는다.
 * Backend의 초 이하 정밀도는 원문에 보존하고, 시간대 없는 문자열은 실제 시점을 알 수 없어 거절한다.
 */
function isTimestamp(value: unknown): value is string {
	if (typeof value !== 'string') return false;
	const parts =
		/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/.exec(
			value
		);
	if (!parts) return false;
	const [, yearText, monthText, dayText, hourText, minuteText, secondText, zone] = parts;
	const [year, month, day, hour, minute, second] = [
		yearText,
		monthText,
		dayText,
		hourText,
		minuteText,
		secondText ?? '0'
	].map(Number);
	const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
	const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
	if (
		month < 1 ||
		month > 12 ||
		day < 1 ||
		day > days[month - 1] ||
		hour > 23 ||
		minute > 59 ||
		second > 59
	)
		return false;
	if (zone !== 'Z') {
		const zoneHour = Number(zone.slice(1, 3));
		const zoneMinute = Number(zone.slice(4, 6));
		if (zoneHour > 18 || zoneMinute > 59 || (zoneHour === 18 && zoneMinute !== 0)) return false;
	}
	return Number.isFinite(Date.parse(value));
}

/**
 * 실제 JSON 규칙의 정수·단위·환산 분·일시를 확인하고 화면에 필요한 필드만 반환한다.
 * 안전 정수를 벗어난 번호·버전이나 서로 다른 간격을 뜻하는 필드는 응답 오류로 거절한다.
 */
export function parseReminderRule(value: unknown): DeadlineReminderRule {
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidReminderResponse();
	const dto = value as Record<string, unknown>;
	const interval = validateReminderInterval(dto.value, dto.unit);
	if (
		typeof dto.value !== 'number' ||
		!interval.valid ||
		!isSafeRuleNumber(dto.id) ||
		!isSafeRuleNumber(dto.revision) ||
		dto.offsetMinutes !== interval.offsetMinutes ||
		!isTimestamp(dto.effectiveFrom) ||
		!isTimestamp(dto.createdAt) ||
		!isTimestamp(dto.updatedAt)
	)
		throw invalidReminderResponse();
	return {
		id: dto.id,
		...interval.interval,
		offsetMinutes: interval.offsetMinutes,
		effectiveFrom: dto.effectiveFrom,
		revision: dto.revision,
		createdAt: dto.createdAt,
		updatedAt: dto.updatedAt
	};
}

/** 빈 목록을 그대로 반환하고, 중복 번호·중복 간격 또는 잘못된 규칙이 섞인 목록은 통째로 거절한다. */
export function parseReminderRules(value: unknown): DeadlineReminderRule[] {
	if (!Array.isArray(value)) throw invalidReminderResponse();
	const rules = value.map(parseReminderRule);
	if (
		new Set(rules.map((rule) => rule.id)).size !== rules.length ||
		new Set(rules.map((rule) => rule.offsetMinutes)).size !== rules.length
	)
		throw invalidReminderResponse();
	return rules;
}
