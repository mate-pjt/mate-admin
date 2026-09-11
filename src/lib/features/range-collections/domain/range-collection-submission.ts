import type {
	RangeCreateInput,
	RangePreview,
	RangePreviewInput,
	RangeRequest
} from './range-collection';
import {
	normalizeRangeCreateInput,
	normalizeRangePreviewInput,
	rangeInstantNanos
} from './range-collection-input';
import { toRangeError, type RangeError } from './range-collection-error';

export interface RangeSubmissionState {
	previewPhase: 'idle' | 'loading' | 'ready' | 'error';
	preview: RangePreview | null;
	previewError: RangeError | null;
	phase: 'editing' | 'sending' | 'uncertain' | 'recovering' | 'received' | 'rejected';
	requestKey: string | null;
	hasBody: boolean;
	receipt: RangeRequest | null;
	error: RangeError | null;
	waitTimedOut: boolean;
}
/** 화면 응답 대기 종료일 뿐 서버 처리의 취소나 실패를 뜻하지 않는다. */
class RangeResponseWaitTimeout extends Error {}
/** 알려지지 않은 작업·사유·종류가 섞인 계획으로 고비용 접수를 승인하지 않는다. */
export function isKnownRangePreview(preview: RangePreview): boolean {
	return (
		preview.operation.kind === 'known' &&
		preview.mode.kind === 'known' &&
		preview.collectionProfile.kind === 'known' &&
		preview.expectedOperations.every((item) => item.kind === 'known') &&
		[
			...preview.selectedIntervals,
			...preview.acceptedIntervals,
			...preview.excludedIntervals,
			...preview.conflictingIntervals
		].every(
			(item) =>
				item.kind.kind === 'known' &&
				item.reason?.kind !== 'unknown' &&
				item.reservationStatus?.kind !== 'unknown'
		)
	);
}
/** 서버 만료 시각을 비교하는 화면 보호다. 서버의 최종 TTL·계획 검증을 대신하지 않는다. */
export function canConfirmRangePreview(preview: RangePreview | null, now: number): boolean {
	return (
		preview !== null &&
		isKnownRangePreview(preview) &&
		BigInt(Math.trunc(now)) * 1_000_000n < rangeInstantNanos(preview.expiresAt) &&
		(preview.summary.targetCount > 0 ||
			(preview.noAction && preview.mode.kind === 'known' && preview.mode.value === 'MISSING_ONLY'))
	);
}
/** 접수 단서가 남은 동안 다른 UUID로 새 요청을 만들 수 없다. */
export function isRangeSubmissionLocked(state: RangeSubmissionState): boolean {
	return ['sending', 'uncertain', 'recovering'].includes(state.phase);
}

interface Dependencies {
	preview(input: RangePreviewInput): Promise<RangePreview>;
	create(input: RangeCreateInput): Promise<RangeRequest>;
	recover(key: string): Promise<RangeRequest>;
	/** UUID 기록 실패 시 전송하지 않는다. 본문은 이 경계로 넘기지 않는다. */
	recoveryKey(key: string | null): void;
	changed(state: RangeSubmissionState): void;
	uuid(): string;
	now(): number;
}

/** 미리보기 취소와 이미 전송한 접수를 별도 세대로 관리하며, 본문은 이 인스턴스의 메모리에만 둔다. */
export function createRangeSubmission(deps: Dependencies, recoveryKey: string | null = null) {
	let state: RangeSubmissionState = {
		previewPhase: 'idle',
		preview: null,
		previewError: null,
		phase: recoveryKey ? 'uncertain' : 'editing',
		requestKey: recoveryKey,
		hasBody: false,
		receipt: null,
		error: null,
		waitTimedOut: false
	};
	let active = true;
	let previewGeneration = 0;
	let submissionGeneration = 0;
	let fixedBody: RangeCreateInput | null = null;
	let previewInput: RangePreviewInput | null = null;
	const waiting = new Set<() => void>();
	/** 응답 대기를 30초로 제한한다. 종료 뒤 성공·거절도 소비하되 상태로 전달하지 않는다. */
	function bounded<T>(request: () => Promise<T>): Promise<T> {
		return new Promise<T>((resolve, reject) => {
			let settled = false;
			/** 먼저 끝난 한 결과만 전달하고 대기 타이머·종료 콜백을 함께 해제한다. */
			function finish(action: () => void) {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				waiting.delete(cancel);
				action();
			}
			// 화면 종료는 기다리는 호출만 풀며 실제 HTTP 처리를 취소하지 않는다.
			const cancel = () => finish(() => reject(new Error('화면 응답 대기 종료')));
			waiting.add(cancel);
			const timer = setTimeout(() => finish(() => reject(new RangeResponseWaitTimeout())), 30_000);
			try {
				request().then(
					(value) => finish(() => resolve(value)),
					(error) => finish(() => reject(error))
				);
			} catch (error) {
				finish(() => reject(error));
			}
		});
	}
	/** 화면 공개 상태에 업무 본문을 넣지 않고 새 바깥 객체로 변경을 전달한다. */
	function update(patch: Partial<RangeSubmissionState>) {
		state = { ...state, ...patch };
		if (active) deps.changed(state);
	}
	/** 입력 변경과 취소는 미리보기만 폐기하며 전송한 UUID에는 영향을 주지 않는다. */
	function invalidatePreview() {
		if (!active || isRangeSubmissionLocked(state)) return;
		previewGeneration++;
		previewInput = null;
		update({ previewPhase: 'idle', preview: null, previewError: null, waitTimedOut: false });
	}
	/** 입력에 대한 미리보기를 한 번 조회하고 입력 변경 뒤의 늦은 결과는 표시하지 않는다. */
	async function preview(input: RangePreviewInput) {
		if (!active || isRangeSubmissionLocked(state) || state.phase === 'received') return;
		const generation = ++previewGeneration;
		update({ previewPhase: 'loading', preview: null, previewError: null, waitTimedOut: false });
		try {
			const normalized = normalizeRangePreviewInput(input);
			const result = await bounded(() => deps.preview(normalized));
			if (!active || generation !== previewGeneration) return;
			// 응답의 상세 포함 선택이 요청과 다르면 다른 비용의 계획으로 접수하지 않는다.
			if (
				result.collectionProfile.kind === 'known' &&
				result.collectionProfile.value !== (normalized.collectionProfile ?? 'LIST_ONLY')
			) {
				throw new Error('미리보기 수집 범위가 요청과 다릅니다.');
			}
			previewInput = normalized;
			update({ previewPhase: 'ready', preview: result, previewError: null });
		} catch (error) {
			if (active && generation === previewGeneration)
				update({
					previewPhase: 'error',
					previewError: toRangeError(error, 'preview'),
					waitTimedOut: error instanceof RangeResponseWaitTimeout
				});
		}
	}
	/** 확인된 접수증을 표시하며 URL 정리 실패로 이미 확인한 접수를 불명확으로 되돌리지 않는다. */
	function receive(receipt: RangeRequest) {
		update({ phase: 'received', receipt, error: null, waitTimedOut: false });
		try {
			deps.recoveryKey(null);
		} catch {
			/* URL에 남아도 같은 키의 조회 복구만 허용한다. */
		}
	}
	/** 고정 본문을 한 번 전송한다. 재전송의 거절도 이전 불명확한 접수를 부정할 근거로 쓰지 않는다. */
	async function send(retry: boolean) {
		if (!fixedBody) return;
		const generation = ++submissionGeneration;
		update({ phase: 'sending', error: null, waitTimedOut: false });
		try {
			const result = await bounded(() => deps.create(structuredClone(fixedBody!)));
			if (active && generation === submissionGeneration) receive(result);
		} catch (error) {
			if (!active || generation !== submissionGeneration) return;
			const failure = toRangeError(error, 'create');
			const rejected = !retry && failure.acceptance === 'rejected';
			update({
				phase: rejected ? 'rejected' : 'uncertain',
				error: retry ? { ...failure, acceptance: 'unknown' } : failure,
				waitTimedOut: error instanceof RangeResponseWaitTimeout
			});
			if (rejected) {
				try {
					deps.recoveryKey(null);
				} catch {
					/* 확인된 거절 상태를 유지한다. */
				}
			}
		}
	}
	/** 최초 확인 때 UUID와 본문을 고정하고 복구 키를 URL에 기록한 뒤에만 전송한다. */
	async function submit(reason: string, forceConfirmed: boolean) {
		if (
			!active ||
			isRangeSubmissionLocked(state) ||
			state.phase === 'received' ||
			!canConfirmRangePreview(state.preview, deps.now()) ||
			!previewInput ||
			!state.preview
		)
			return;
		try {
			const body = normalizeRangeCreateInput({
				...previewInput,
				requestKey: deps.uuid(),
				reason,
				forceConfirmed,
				preview: {
					previewedAt: state.preview.previewedAt,
					stateFingerprint: state.preview.stateFingerprint
				}
			});
			deps.recoveryKey(body.requestKey);
			fixedBody = structuredClone(body);
			update({ requestKey: body.requestKey, hasBody: true });
		} catch (error) {
			update({ error: { ...toRangeError(error, 'create'), acceptance: 'not-sent' } });
			return;
		}
		await send(false);
	}
	/** 명시적 클릭으로만 같은 본문을 재전송하며 새 UUID나 미리보기를 만들지 않는다. */
	async function retry() {
		if (!active || state.phase !== 'uncertain' || !fixedBody) return;
		await send(true);
	}
	/** 수동 GET을 한 번씩 보내며 404나 인증 오류로 앞선 접수를 실패라고 확정하지 않는다. */
	async function recover() {
		if (!active || state.phase !== 'uncertain' || !state.requestKey) return;
		const generation = ++submissionGeneration;
		const key = state.requestKey;
		update({ phase: 'recovering', error: null, waitTimedOut: false });
		try {
			const result = await bounded(() => deps.recover(key));
			if (active && generation === submissionGeneration) receive(result);
		} catch (error) {
			if (active && generation === submissionGeneration)
				update({
					phase: 'uncertain',
					error: toRangeError(error, 'recovery'),
					waitTimedOut: error instanceof RangeResponseWaitTimeout
				});
		}
	}
	/** 확정 결과 이후의 명시적 조작만 입력 화면으로 돌아가며 미해결 키는 폐기하지 않는다. */
	function startNew() {
		if (!active || !['received', 'rejected'].includes(state.phase)) return;
		fixedBody = null;
		invalidatePreview();
		update({ phase: 'editing', requestKey: null, hasBody: false, receipt: null, error: null });
	}
	/** 화면 종료 뒤 결과 반영을 막되 실제 전송을 취소했다고 간주하지 않고 URL 키를 남긴다. */
	function dispose() {
		active = false;
		previewGeneration++;
		submissionGeneration++;
		for (const cancel of waiting) cancel();
	}
	return {
		get state() {
			return state;
		},
		preview,
		invalidatePreview,
		submit,
		retry,
		recover,
		startNew,
		dispose
	};
}
