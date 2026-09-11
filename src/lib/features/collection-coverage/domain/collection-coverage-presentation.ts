import type { StatusTone } from '$lib/ui/status-badge/status-tone';
import type {
	CoverageGroupKey,
	CoverageSlot,
	CoverageState,
	CoverageStatus
} from './collection-coverage';
import type { CoverageReadError } from './collection-coverage-error';
import { CoverageQueryError } from './collection-coverage-error';
import {
	coverageInstantNanos,
	isCoverageDate,
	parseCoverageUrlQuery,
	type CoverageUrlQuery
} from './collection-coverage-query';

export const coverageBusinessLabels = {
	CONSTRUCTION: '공사',
	GOODS: '물품',
	SERVICE: '용역'
} as const;
export interface CoverageBadge {
	label: string;
	tone: StatusTone;
}
const badges: Record<string, CoverageBadge> = {
	NOT_APPLICABLE: { label: '확인 대상 없음', tone: 'neutral' },
	MISSING: { label: '검증 근거 부족', tone: 'warning' },
	PARTIAL: { label: '일부 검증 완료', tone: 'warning' },
	VERIFIED: { label: '검증 완료', tone: 'success' },
	UNKNOWN: { label: '미확인', tone: 'neutral' },
	OUTSIDE_SCOPE: { label: '관리 범위 밖', tone: 'neutral' },
	FULL: { label: '전체 관리', tone: 'info' },
	RUNNING: { label: '수집 중', tone: 'info' },
	COMPLETED: { label: '실행 완료', tone: 'success' },
	PARTIALLY_FAILED: { label: '일부 실패', tone: 'warning' },
	FAILED: { label: '실행 실패', tone: 'danger' }
};

/** 서버에 새 상태가 생겨도 정상색을 쓰지 않는다. 미확인은 실제 0건과 다르다. */
export function coverageStateBadge(state: CoverageState<string>): CoverageBadge {
	return state.kind === 'unknown'
		? { label: '알 수 없는 상태', tone: 'neutral' }
		: (badges[state.value] ?? { label: '알 수 없는 상태', tone: 'neutral' });
}
/** 조회 operation을 해석하지 못하면 VERIFIED 문자열만으로 완료라고 표시하지 않는다. */
export function listCoverageBadge(
	operation: CoverageState<'BID_NOTICE_LIST'>,
	status: CoverageStatus
): CoverageBadge {
	return operation.kind === 'unknown'
		? { label: '조회 종류 미확인', tone: 'neutral' }
		: coverageStateBadge(status);
}
export interface CoverageSlotBadge extends CoverageBadge {
	compactLabel: string;
	compactContext: string;
}
/** 서버의 검증 상태를 바꾸지 않고, 확인 대상분의 완료와 30분 전체 완료가 다른 조건을 함께 보여준다. */
export function coverageSlotBadge(coverage: CoverageSlot['listCoverage']): CoverageSlotBadge {
	const badge = listCoverageBadge(coverage.operation, coverage.coverageStatus);
	const context: string[] = [];
	const compactContext: string[] = [];
	if (coverage.hasFuturePeriod) {
		context.push('미래 포함');
		compactContext.push('미래');
	}
	if (coverage.hasGracePeriod) {
		context.push('유예 포함');
		compactContext.push('유예');
	}
	if (coverage.scopeStatus.kind === 'unknown') {
		context.push('관리 범위 미확인');
		compactContext.push('관리 미확인');
	} else if (coverage.scopeStatus.value !== 'FULL') {
		context.push(coverageScopeBadge(coverage.scopeStatus).label);
		compactContext.push(coverage.scopeStatus.value === 'PARTIAL' ? '일부 관리' : '관리 밖');
	}
	const conditionalCompletion = badge.tone === 'success' && context.length > 0;
	const label = conditionalCompletion ? '확인 대상분 완료' : badge.label;
	const compactLabels: Record<string, string> = {
		'확인 대상 없음': '대상 없음',
		'검증 근거 부족': '부족',
		'일부 검증 완료': '부분',
		'검증 완료': '완료',
		'확인 대상분 완료': '대상 완료',
		미확인: '미확인',
		'알 수 없는 상태': '미확인',
		'조회 종류 미확인': '종류 미확인'
	};
	return {
		label: [label, ...context].join(' · '),
		tone: conditionalCompletion
			? coverage.scopeStatus.kind === 'unknown'
				? 'neutral'
				: 'info'
			: badge.tone,
		compactLabel: compactLabels[label] ?? '미확인',
		compactContext: compactContext.join(' · ')
	};
}
/** 관리 범위의 PARTIAL을 검증 부분 완료와 다른 말로 보여준다. */
export function coverageScopeBadge(state: CoverageState<string>): CoverageBadge {
	return state.kind === 'known' && state.value === 'PARTIAL'
		? { label: '일부 관리', tone: 'info' }
		: coverageStateBadge(state);
}
/** 지원된 실제 업무·등록/변경 그룹의 이름을 화면에 표시한다. */
export function coverageGroupLabel(group: CoverageGroupKey): string {
	const business = {
		GET_BID_PBLANC_LIST_INFO_CNSTWK: '공사',
		GET_BID_PBLANC_LIST_INFO_THNG: '물품',
		GET_BID_PBLANC_LIST_INFO_SERVC: '용역'
	}[group.sourceOperation];
	return `${business} · ${group.queryType === 'REGISTERED_AT' ? '등록일 조회' : '변경일 조회'}`;
}
/** 표시만 KST로 변환한다. 정밀한 UTC 원문은 별도 근거 필드에서 그대로 제공한다. */
export function formatCoverageInstant(value: string): string {
	return new Intl.DateTimeFormat('ko-KR', {
		timeZone: 'Asia/Seoul',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hourCycle: 'h23'
	}).format(new Date(value));
}
/** 칸 경계의 시·분을 KST로 표시하며 마지막 끝은 다음 날 00:00임을 명시한다. */
export function coverageSlotLabel(start: string, endExclusive: string): string {
	const formatter = new Intl.DateTimeFormat('en-GB', {
		timeZone: 'Asia/Seoul',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	});
	const end = formatter.format(new Date(endExclusive));
	return `${formatter.format(new Date(start))}–${end === '00:00' ? '다음 날 00:00' : end}`;
}
/** 응답 배열 순서 대신 검증된 실제 UTC 시작 시각으로 48칸을 배치한다. */
export function sortCoverageSlots(slots: CoverageSlot[]): CoverageSlot[] {
	return slots.toSorted((left, right) => {
		const difference =
			coverageInstantNanos(left.windowStart)! - coverageInstantNanos(right.windowStart)!;
		return difference < 0n ? -1 : difference > 0n ? 1 : 0;
	});
}
/** 합계 시간을 하루로 환산하거나 반올림하여 근거가 더 많은 것처럼 보이지 않게 한다. */
export function formatCoverageSeconds(seconds: number): string {
	return `${Math.floor(seconds / 3600).toLocaleString('ko-KR')}시간 ${Math.floor((seconds % 3600) / 60)}분 ${seconds % 60}초`;
}
/** 선택 필터가 하나라도 있으면 명시 입력으로 취급해 기본 월로 덮어쓰지 않는다. */
export function hasCoverageSelection(params: URLSearchParams): boolean {
	return ['startDate', 'endDate', 'businessType', 'date'].some((key) => params.has(key));
}
/** 최초 진입의 기본 월만 클라이언트 현재 시각으로 고른다. 현황 판단은 서버 asOf를 사용한다. */
export function currentKstMonth(now: Date): CoverageUrlQuery {
	const kst = new Date(now.getTime() + 9 * 3_600_000);
	const year = kst.getUTCFullYear();
	const month = kst.getUTCMonth();
	return {
		startDate: `${year}-${String(month + 1).padStart(2, '0')}-01`,
		endDate: new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10)
	};
}
/** 상세 path 날짜가 원천이다. 돌아갈 범위는 둘 다 생략된 직접 진입일 때만 해당 하루로 잡는다. */
export function coverageDayNavigation(date: string, params: URLSearchParams): CoverageUrlQuery {
	if (!isCoverageDate(date)) throw new CoverageQueryError();
	const selection = new URLSearchParams(params);
	if (!selection.has('startDate') && !selection.has('endDate')) {
		selection.set('startDate', date);
		selection.set('endDate', date);
	}
	const query = parseCoverageUrlQuery(selection);
	if (
		date < query.startDate ||
		date > query.endDate ||
		(query.date !== undefined && query.date !== date)
	)
		throw new CoverageQueryError();
	return query;
}
/** 인증·미배포·응답 계약 문제를 미확인 데이터나 빈 날짜로 바꾸지 않고 안내한다. */
export function coverageErrorMessage(error: CoverageReadError): {
	title: string;
	description: string;
} {
	const messages: Record<CoverageReadError['kind'], [string, string]> = {
		contract: [
			'응답 형식을 확인할 수 없습니다.',
			'서버의 수집 범위 계약과 맞지 않아 결과를 표시하지 않았습니다.'
		],
		query: [
			'조회 조건을 확인해주세요.',
			'유효한 날짜 두 개와 최대 93일 범위, 지원 업무를 선택해주세요.'
		],
		unauthenticated: [
			'로그인이 필요합니다.',
			'관리자 인증이 필요합니다. 인증 연동 상태를 확인해주세요.'
		],
		forbidden: ['접근 권한이 없습니다.', '서버에서 이 조회의 권한을 허용하지 않았습니다.'],
		'not-found': [
			'조회 경로를 사용할 수 없습니다.',
			'조회 API 배포 여부와 날짜 주소를 확인해주세요. 빈 데이터라는 뜻은 아닙니다.'
		],
		conflict: [
			'현재 조회를 처리하지 못했습니다.',
			'서버에서 경합을 알렸습니다. 잠시 뒤 다시 조회해주세요.'
		],
		'rate-limited': [
			'조회가 잠시 제한되었습니다.',
			'반복 요청하지 말고 잠시 뒤 다시 조회해주세요.'
		],
		'range-limit': [
			'조회 근거가 너무 많습니다.',
			'날짜 범위나 업무 대상을 좁혀 다시 조회해주세요.'
		],
		server: [
			'서버에서 현황을 불러오지 못했습니다.',
			'잠시 뒤 다시 조회해주세요. 기존 인증의 실패를 뜻하지 않습니다.'
		],
		http: ['현황을 조회하지 못했습니다.', '조회 조건과 서버 상태를 확인해주세요.'],
		network: ['서버에 연결하지 못했습니다.', '네트워크 연결을 확인한 뒤 다시 조회해주세요.']
	};
	const [title, description] = messages[error.kind];
	return { title, description };
}
