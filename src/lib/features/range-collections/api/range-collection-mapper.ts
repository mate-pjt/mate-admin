import {
	rangeIntervalKinds,
	rangeIntervalReasons,
	rangeModes,
	rangeCollectionProfiles,
	rangeExpectedOperations,
	rangeRequestStatuses,
	rangeReservationStatuses,
	rangeTargetStatuses,
	rangeOperationStatuses,
	type RangeInterval,
	type RangePreview,
	type RangeRequest,
	type RangeRequestDetail,
	type RangeState,
	type RangeTarget
} from '../domain/range-collection';
import type {
	RangeIntervalDto,
	RangePageDto,
	RangePreviewDto,
	RangeRequestDetailDto,
	RangeRequestDto,
	RangeTargetDto
} from './range-collection-dto';

/** 새 enum을 정상 상태로 변환하지 않고 원문을 가진 미지원 상태로 남긴다. */
function state<T extends string>(raw: string, known: readonly T[]): RangeState<T> {
	return known.includes(raw as T) ? { kind: 'known', value: raw as T } : { kind: 'unknown', raw };
}
/** 제외·경합 사유와 nullable 근거를 분리해 0 또는 성공 의미를 만들지 않는다. */
function interval(dto: RangeIntervalDto): RangeInterval {
	return {
		...dto,
		group: { ...dto.group },
		kind: state(dto.kind, rangeIntervalKinds),
		reason: dto.reason === null ? null : state(dto.reason, rangeIntervalReasons),
		reservationStatus:
			dto.reservationStatus === null ? null : state(dto.reservationStatus, rangeReservationStatuses)
	};
}
/** preview의 원선택과 실행 부분을 그대로 유지하며 검증 상태를 새로 계산하지 않는다. */
export function toRangePreview(dto: RangePreviewDto): RangePreview {
	return {
		...dto,
		mode: state(dto.mode, rangeModes),
		collectionProfile: state(dto.collectionProfile, rangeCollectionProfiles),
		expectedOperations: dto.expectedOperations.map((raw) => state(raw, rangeExpectedOperations)),
		operation: state(dto.operation, ['BID_NOTICE_LIST']),
		selectedIntervals: dto.selectedIntervals.map(interval),
		acceptedIntervals: dto.acceptedIntervals.map(interval),
		excludedIntervals: dto.excludedIntervals.map(interval),
		conflictingIntervals: dto.conflictingIntervals.map(interval)
	};
}
/** 접수 상태와 서버 terminal을 보존한다. ACCEPTED나 unknown을 실행 완료로 바꾸지 않는다. */
export function toRangeRequest(dto: RangeRequestDto): RangeRequest {
	return {
		...dto,
		mode: state(dto.mode, rangeModes),
		collectionProfile: state(dto.collectionProfile, rangeCollectionProfiles),
		expectedOperations: dto.expectedOperations.map((raw) => state(raw, rangeExpectedOperations)),
		operation: state(dto.operation, ['BID_NOTICE_LIST']),
		status: state(dto.status, rangeRequestStatuses)
	};
}
/** 정밀도 검증을 통과한 기존 숫자 runId만 문자열로 바꾸고 아직 없는 ID는 null로 남긴다. */
function target(dto: RangeTargetDto): RangeTarget {
	return {
		...dto,
		status: state(dto.status, rangeTargetStatuses),
		runId: dto.runId === null ? null : String(dto.runId),
		operations:
			dto.operations?.map((item) => ({
				...item,
				operation: state(item.operation, rangeExpectedOperations),
				status: state(item.status, rangeOperationStatuses)
			})) ?? null
	};
}
export function toRangeRequestPage(dto: RangePageDto<RangeRequestDto>) {
	return { ...dto, items: dto.items.map(toRangeRequest) };
}
/** 서로 다른 페이지의 근거는 합쳐서 완료를 추정하지 않고 각 전체 수와 함께 전달한다. */
export function toRangeRequestDetail(dto: RangeRequestDetailDto): RangeRequestDetail {
	return {
		request: toRangeRequest(dto.request),
		targets: { ...dto.targets, items: dto.targets.items.map(target) },
		intervals: { ...dto.intervals, items: dto.intervals.items.map(interval) }
	};
}
