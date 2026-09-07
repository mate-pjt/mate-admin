import { ApiError } from '$lib/api/api-error';
import { deleteJson, getJson, postJson, putJson } from '$lib/api/http-client';
import {
	isSafeRuleNumber,
	validateReminderInterval,
	type DeadlineReminderRule,
	type ReminderInterval
} from '../domain/deadline-reminder-rule';
import {
	invalidReminderResponse,
	parseReminderRule,
	parseReminderRules
} from './deadline-reminder-contract';

const PATH = '/v1/admin/bid-notice-deadline-reminder-rules';

/** 입력 간격을 현재 목록과 다시 비교해 이미 있는 간격이나 범위를 벗어난 값을 통신 전에 거절한다. */
function checkedInterval(
	input: ReminderInterval,
	rules: readonly DeadlineReminderRule[],
	editingId?: number
): ReminderInterval {
	const result = validateReminderInterval(input.value, input.unit, rules, editingId);
	if (!result.valid)
		throw new ApiError(
			result.message,
			400,
			result.reason === 'duplicate' ? 'LOCAL_DUPLICATE_INTERVAL' : 'LOCAL_INVALID_INTERVAL'
		);
	return result.interval;
}

/** 사용자가 확인한 규칙 번호와 버전만 보내며 손상되거나 유효하지 않은 숫자는 통신 전에 거절한다. */
function checkTarget(id: number, expectedRevision: number): void {
	if (!isSafeRuleNumber(id) || !isSafeRuleNumber(expectedRevision))
		throw new ApiError(
			'규칙 번호 또는 버전을 확인할 수 없습니다. 목록을 다시 조회해 주세요.',
			400,
			'LOCAL_INVALID_RULE_TARGET'
		);
}

/**
 * 주어진 fetch 함수로 Backend의 활성 규칙을 조회·검증해 반환한다.
 * 빈 배열도 정상이며 초기 규칙을 임의로 만들지 않는다. 통신·응답 오류는 호출자에게 전달한다.
 */
export async function getDeadlineReminderRules(
	fetcher: typeof fetch
): Promise<DeadlineReminderRule[]> {
	return parseReminderRules(await getJson<unknown>(fetcher, PATH));
}

/**
 * 현재 목록과 비교한 간격을 한 번 생성하고 서버가 저장한 규칙을 반환한다.
 * 응답이 요청 간격과 다르거나 읽을 수 없으면 오류를 전달한다. 저장 여부 확인 전 자동 재전송하지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param input 추가할 양의 정수 간격과 일·시간·분 단위
 * @param rules 중복 비교에 사용할 현재 활성 규칙 목록
 * @returns 서버가 저장한 규칙. 최신 전체 목록은 호출자가 다시 조회한다.
 */
export async function createDeadlineReminderRule(
	fetcher: typeof fetch,
	input: ReminderInterval,
	rules: readonly DeadlineReminderRule[]
): Promise<DeadlineReminderRule> {
	const body = checkedInterval(input, rules);
	const saved = parseReminderRule(await postJson<unknown>(fetcher, PATH, body));
	if (saved.value !== body.value || saved.unit !== body.unit) throw invalidReminderResponse();
	return saved;
}

/**
 * 조회 후 확인한 버전으로 해당 규칙을 한 번 수정한다. 같은 간격의 자기 규칙은 중복에서 제외한다.
 * 적용 시작 시각은 서버 결과를 그대로 사용하며 충돌 시 새 버전으로 재전송하지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param id 수정할 규칙 번호
 * @param expectedRevision 사용자가 조회 후 확인한 버전
 * @param input 새 간격과 표시 단위
 * @param rules 자기 외 중복 비교에 사용할 현재 활성 규칙 목록
 * @returns 서버가 저장한 규칙. 대상·간격 불일치나 잘못된 응답은 오류로 전달한다.
 */
export async function updateDeadlineReminderRule(
	fetcher: typeof fetch,
	id: number,
	expectedRevision: number,
	input: ReminderInterval,
	rules: readonly DeadlineReminderRule[]
): Promise<DeadlineReminderRule> {
	checkTarget(id, expectedRevision);
	const body = checkedInterval(input, rules, id);
	const saved = parseReminderRule(
		await putJson<unknown>(fetcher, `${PATH}/${id}`, { ...body, expectedRevision })
	);
	if (saved.id !== id || saved.value !== body.value || saved.unit !== body.unit)
		throw invalidReminderResponse();
	return saved;
}

/**
 * 확인한 규칙과 버전을 경로·query로 보내 한 번 삭제한다. 성공 시 반환할 규칙은 없다.
 * 오류는 호출자가 표시하며 삭제가 기존 알림 이력을 지웠다고 추정하지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param id 삭제할 규칙 번호
 * @param expectedRevision 사용자가 조회 후 확인한 버전
 * @returns HTTP 200의 data 없는 성공을 확인하면 값 없이 완료한다. 목록은 호출자가 다시 조회한다.
 */
export async function deleteDeadlineReminderRule(
	fetcher: typeof fetch,
	id: number,
	expectedRevision: number
): Promise<void> {
	checkTarget(id, expectedRevision);
	await deleteJson(
		fetcher,
		`${PATH}/${id}`,
		new URLSearchParams({ expectedRevision: String(expectedRevision) })
	);
}
