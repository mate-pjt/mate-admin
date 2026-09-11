import {
	coverageInstantNanos,
	isCoverageDate
} from '$lib/features/collection-coverage/domain/collection-coverage-query';
import { formatCoverageInstant } from '$lib/features/collection-coverage/domain/collection-coverage-presentation';
import type { StatusTone } from '$lib/ui/status-badge/status-tone';
import type { RangeError } from './range-collection-error';
import { RangeInputError } from './range-collection-error';
import type {
	RangeInterval,
	RangeRequest,
	RangeTarget,
	RangeCollectionPlan
} from './range-collection';
import type { RangeOperationObservation } from './range-collection';
import { rangeInstantNanos } from './range-collection-input';

/** 수행 계획의 목적만 표시하며 작업 성공이나 상세 정보 공개 여부로 해석하지 않는다. */
export function rangeCollectionPlanLabel(plan: RangeCollectionPlan): string {
	if (plan.collectionProfile.kind === 'unknown')
		return `미지원 수집 범위 (${plan.collectionProfile.raw})`;
	return plan.collectionProfile.value === 'LIST_ONLY' ? '목록만 수집' : '목록과 상세 포함';
}
/** 서버가 고정한 단계를 그대로 이름으로 표시한다. 미지원 단계는 성공 명칭으로 바꾸지 않는다. */
const operationLabels = {
	BID_NOTICE_LIST: '공고 목록',
	LICENSE_LIMIT: '면허',
	PARTICIPATION_REGION: '참가 지역',
	BASE_AMOUNT: '기초금액·A값',
	PURCHASE_ITEM: '구매품목',
	BID_RESULT: '개찰·낙찰'
};
/** 서버 계획의 단계만 이름으로 나열하며 관측 결과를 합성하지 않는다. */
export function rangeExpectedOperationsLabel(plan: RangeCollectionPlan): string {
	return plan.expectedOperations
		.map((item) => (item.kind === 'known' ? operationLabels[item.value] : `미지원 (${item.raw})`))
		.join(' / ');
}

/** 단계 장부의 상태만 표시한다. 처리 완료도 공고 공개나 상세 값 확보를 의미하지 않는다. */
export function rangeOperationBadge(item: RangeOperationObservation): {
	label: string;
	tone: StatusTone;
} {
	if (item.operation.kind === 'unknown' || item.status.kind === 'unknown')
		return {
			label: `미지원 단계 상태 (${item.status.kind === 'unknown' ? item.status.raw : item.status.value})`,
			tone: 'neutral'
		};
	const labels = {
		PENDING: '대기',
		RUNNING: '처리 중',
		COMPLETED: '처리 완료',
		PARTIALLY_FAILED: '일부 실패',
		FAILED: '실패',
		SKIPPED: '건너뜀',
		ABORTED: '중단'
	};
	return {
		label: labels[item.status.value],
		tone:
			item.status.value === 'FAILED'
				? 'danger'
				: item.status.value === 'PARTIALLY_FAILED'
					? 'warning'
					: 'neutral'
	};
}

/** 수행 계획과 동일한 단계 이름을 쓰되 결과 자체에 없는 단계를 추가하지 않는다. */
export function rangeOperationLabel(item: RangeOperationObservation): string {
	return item.operation.kind === 'known'
		? operationLabels[item.operation.value]
		: `미지원 (${item.operation.raw})`;
}

/** 브라우저 시간대 대신 고정 KST 입력을 UTC 분 경계로 바꾸며 잘못된 날짜의 자동 보정을 막는다. */
export function rangeKstInputToUtc(value: string): string {
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || !isCoverageDate(value.slice(0, 10)))
		throw new RangeInputError('KST datetime');
	const hour = Number(value.slice(11, 13));
	const minute = Number(value.slice(14, 16));
	if (hour > 23 || minute > 59) throw new RangeInputError('KST datetime');
	const result = new Date(`${value}:00+09:00`).toISOString();
	if (coverageInstantNanos(result) === null) throw new RangeInputError('KST datetime');
	return result.replace('.000Z', 'Z');
}
/** 검증된 UTC 분을 브라우저 시간대와 무관한 KST 입력 문자열로 되돌린다. */
export function rangeUtcToKstInput(value: string): string {
	const nanos = rangeInstantNanos(value);
	if (
		nanos < rangeInstantNanos('1999-12-31T15:00:00Z') ||
		nanos >= rangeInstantNanos('9998-12-31T15:00:00Z') ||
		nanos % 60_000_000_000n !== 0n
	)
		throw new RangeInputError('entry.instant');
	return new Date(Number(nanos / 1_000_000n) + 9 * 3600_000).toISOString().slice(0, 16);
}
/** 원입력을 자르지 않고 기간 초과·미래 입력의 수정 이유를 알려 접수를 막는다. 최종 시각 판정은 서버 책임이다. */
export function rangeWindowInputIssue(start: string, end: string, now: number): string | null {
	if (!start || !end) return null;
	try {
		const windowStart = rangeKstInputToUtc(start);
		const windowEndExclusive = rangeKstInputToUtc(end);
		rangeUtcToKstInput(windowStart);
		rangeUtcToKstInput(windowEndExclusive);
		const from = rangeInstantNanos(windowStart);
		const to = rangeInstantNanos(windowEndExclusive);
		if (from >= to) return '종료 시각은 시작 시각보다 뒤여야 합니다. 원입력을 수정해주세요.';
		if (to - from > 31n * 86_400_000_000_000n)
			return '31일을 초과한 원입력입니다. 자동으로 줄이지 않았으므로 기간을 수정해주세요.';
		if (to > BigInt(Math.trunc(now)) * 1_000_000n)
			return '화면 시각 기준 미래가 포함되어 접수할 수 없습니다. 자동으로 자르지 않았으므로 기간을 수정해주세요. 서버가 최종 판정합니다.';
		return null;
	} catch {
		return '지원된 KST 연도(2000~9998)와 분 단위 시각을 확인해주세요.';
	}
}
/** 실제 UTC 원문을 별도로 남길 수 있도록 화면용 KST 반개구간 설명만 만든다. */
export function rangeWindowLabel(start: string, end: string): string {
	return `${formatCoverageInstant(start)} 이상 — ${formatCoverageInstant(end)} 미만 KST`;
}
/** 시간은 각 그룹의 합산량이며 실제 경과 시간이나 run 개수로 표현하지 않는다. */
export function rangeDurationLabel(seconds: number): string {
	return `${Math.floor(seconds / 3600).toLocaleString('ko-KR')}시간 ${Math.floor((seconds % 3600) / 60)}분 ${seconds % 60}초`;
}
/** 접수와 실행 완료를 구분하고 미지원 작업·모드·상태는 중립으로 남긴다. */
export function rangeReceiptBadge(request: RangeRequest): { label: string; tone: StatusTone } {
	if (
		request.operation.kind === 'unknown' ||
		request.mode.kind === 'unknown' ||
		request.status.kind === 'unknown'
	)
		return { label: '접수 응답의 상태 미지원', tone: 'neutral' };
	return request.status.value === 'NO_ACTION'
		? { label: '실행 불필요', tone: 'info' }
		: { label: request.terminal ? '처리 종료' : '접수됨', tone: 'info' };
}
/** 실제 성공 대상만 성공색으로 표시하고 재시도·검토 종료·미지원 상태를 구분한다. */
export function rangeTargetBadge(target: RangeTarget): { label: string; tone: StatusTone } {
	if (target.status.kind === 'unknown')
		return { label: `미지원 상태 (${target.status.raw})`, tone: 'neutral' };
	if (target.status.value === 'RUNNING') return { label: '실행 중 (RUNNING)', tone: 'info' };
	if (target.status.value === 'RETRY_WAIT')
		return { label: '재시도 대기 (RETRY_WAIT)', tone: 'info' };
	if (target.status.value === 'SUCCEEDED')
		return { label: '수집 성공 (SUCCEEDED)', tone: 'success' };
	if (target.status.value === 'NEEDS_REVIEW')
		return { label: '검토 필요 · 자동 처리 종료 (NEEDS_REVIEW)', tone: 'warning' };
	return {
		label: target.attemptId === null ? '실행 대기 (QUEUED)' : '실행 준비됨 · 실행 대기 (QUEUED)',
		tone: 'info'
	};
}
/** 구간 사유는 값 부재나 미래 enum을 정상으로 추측하지 않고 그대로 구별한다. */
export function rangeIntervalReason(item: RangeInterval): string {
	if (
		item.kind.kind === 'unknown' ||
		item.reason?.kind === 'unknown' ||
		item.reservationStatus?.kind === 'unknown'
	)
		return '미지원 판정';
	if (item.reason === null) return item.kind.value === 'SELECTED' ? '원래 선택' : '접수 가능';
	return {
		ALREADY_VERIFIED: '검증 근거 충족',
		BACKOFF: '재시도 대기',
		NEEDS_REVIEW: '검토 필요',
		RESERVED: '다른 요청이 예약 중'
	}[item.reason.value];
}
/** 내부 오류 문장 대신 공개 상태별 조치만 표시하며 복구 404는 실패 확정으로 안내하지 않는다. */
export function rangeErrorMessage(error: RangeError): string {
	if (error.acceptance === 'not-sent' && error.kind !== 'input')
		return '요청 또는 복구 주소를 준비하지 못해 전송하지 않았습니다. 입력과 브라우저 상태를 확인해주세요.';
	if (
		error.acceptance === 'unknown' &&
		(error.kind === 'preview-expired' || error.kind === 'stale-plan')
	)
		return '이번 재전송은 거절됐지만 최초 접수 여부는 아직 확인되지 않았습니다. 원래 요청 확인으로 조회해주세요.';
	const messages: Record<RangeError['kind'], string> = {
		input: '기간·그룹·페이지 크기·사유 입력을 확인해주세요.',
		contract: '서버 응답을 확인할 수 없습니다. 성공으로 처리하지 않았습니다.',
		limit: '허용된 기간·그룹 또는 처리량 한도를 초과했습니다.',
		disabled: '현재 범위 수집 접수가 비활성화되어 있습니다.',
		'preview-expired': '미리보기가 만료되었습니다. 새 미리보기를 확인해주세요.',
		'stale-plan': '근거 또는 예약 상태가 바뀌었습니다. 새 미리보기를 확인해주세요.',
		'key-conflict': '같은 요청 키에 다른 입력이 있습니다. 기존 요청을 확인해주세요.',
		'no-executable-targets': '현재 실행 가능한 구간이 없습니다. 제외·경합 근거를 확인해주세요.',
		'rate-limited': '요청이 너무 많습니다. 잠시 후 수동으로 다시 확인해주세요.',
		'not-found':
			error.acceptance === 'unknown'
				? '아직 요청을 찾지 못했습니다. 미커밋일 수 있어 접수 실패로 확정할 수 없습니다.'
				: '요청을 찾지 못했습니다.',
		'invalid-history': '서버의 수집 근거 확인이 필요합니다. 운영 담당자에게 확인해주세요.',
		unauthenticated: '로그인이 필요합니다. 접수 상태를 추측하지 말고 인증 상태를 확인해주세요.',
		forbidden: '이 작업을 수행할 권한이 없습니다.',
		conflict: '서버 상태와 충돌했습니다. 기존 요청과 현재 계획을 확인해주세요.',
		server: '서버 오류가 발생했습니다. 접수 결과는 별도로 확인해주세요.',
		http: '요청에 대한 정상 응답을 받지 못했습니다.',
		network: '서버와 통신하지 못했습니다. 자동으로 재전송하지 않습니다.'
	};
	return messages[error.kind];
}
