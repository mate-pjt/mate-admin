import { writable } from 'svelte/store';
import {
	createDeadlineReminderRule,
	deleteDeadlineReminderRule,
	getDeadlineReminderRules,
	updateDeadlineReminderRule
} from '../api/deadline-reminder-api';
import { describeReminderFailure, type ReminderFailure } from './deadline-reminder-error';
import {
	validateReminderInterval,
	type DeadlineReminderRule,
	type ReminderInterval
} from './deadline-reminder-rule';

export type ReminderCommand =
	| { kind: 'create'; input: ReminderInterval }
	| { kind: 'update'; target: DeadlineReminderRule; input: ReminderInterval }
	| { kind: 'delete'; target: DeadlineReminderRule };

export interface ReminderState {
	rules: DeadlineReminderRule[] | null;
	phase: 'idle' | 'loading' | 'confirming' | 'mutating';
	pending: ReminderCommand | null;
	requiresRefresh: boolean;
	saved: boolean;
	message: string;
	failure: ReminderFailure['kind'] | null;
}

/**
 * 최초 조회 목록과 오류를 받아 확인·변경·재조회를 관리한다.
 * 확인 시점의 값과 버전으로 한 번만 요청하며, 화면 퇴장 후 응답과 오래된 조회 결과는 반영하지 않는다.
 */
export function createReminderState(
	fetcher: typeof fetch,
	rules: DeadlineReminderRule[] | null,
	failure: ReminderFailure | null = null
) {
	let state: ReminderState = {
		rules,
		phase: 'idle',
		pending: null,
		requiresRefresh: rules === null,
		saved: false,
		message: failure?.message ?? '',
		failure: failure?.kind ?? null
	};
	const store = writable(state);
	let disposed = false;
	let sequence = 0;

	/** 화면이 살아 있을 때만 새 상태를 알린다. 비동기 완료 뒤 퇴장한 화면을 갱신하지 않는다. */
	function publish(patch: Partial<ReminderState>) {
		if (disposed) return;
		state = { ...state, ...patch };
		store.set(state);
	}

	/**
	 * 목록만 다시 읽는다. 저장 후 조회 실패는 저장 성공 사실을 유지하고 변경을 잠근다.
	 * 결과 불명·충돌 뒤 조회 성공은 새 사용자 확인을 가능하게 할 뿐 이전 변경을 재전송하지 않는다.
	 */
	async function refresh() {
		if (disposed || state.phase === 'mutating' || state.phase === 'confirming') return;
		const request = ++sequence;
		const saved = state.saved;
		const wasBlocked = state.requiresRefresh;
		publish({ phase: 'loading' });
		try {
			const next = await getDeadlineReminderRules(fetcher);
			if (disposed || request !== sequence) return;
			publish({
				rules: next,
				phase: 'idle',
				requiresRefresh: false,
				saved: false,
				failure: null,
				message: saved
					? '변경이 저장되었고 최신 목록을 확인했습니다.'
					: wasBlocked
						? '최신 목록을 확인했습니다. 변경이 필요하면 내용을 검토하고 새로 확인해 주세요.'
						: ''
			});
		} catch (error) {
			if (disposed || request !== sequence) return;
			const failure = describeReminderFailure(error, 'read');
			publish({
				phase: 'idle',
				requiresRefresh: true,
				failure: failure.kind,
				message: saved
					? `변경은 저장되었지만 최신 목록을 읽지 못했습니다. ${failure.message} 재시도는 목록만 조회합니다.`
					: failure.message
			});
		}
	}

	/** 입력 원문을 검증한 뒤 확인할 값을 복사한다. 새로 조회한 규칙과 다른 버전의 편집은 거절한다. */
	function prepare(
		kind: 'create' | 'update' | 'delete',
		value: string,
		unit: unknown,
		target?: DeadlineReminderRule
	): boolean {
		if (disposed || state.phase !== 'idle' || state.requiresRefresh || !state.rules) return false;
		if (
			kind !== 'create' &&
			(!target ||
				!state.rules.some((rule) => rule.id === target.id && rule.revision === target.revision))
		) {
			publish({
				requiresRefresh: true,
				message: '편집한 규칙이 최신 목록과 다릅니다. 목록을 다시 확인해 주세요.'
			});
			return false;
		}
		let pending: ReminderCommand;
		if (kind === 'delete' && target) pending = { kind, target: { ...target } };
		else {
			const checked = validateReminderInterval(
				value,
				unit,
				state.rules,
				kind === 'update' ? target?.id : undefined
			);
			if (!checked.valid) {
				publish({ message: checked.message });
				return false;
			}
			pending =
				kind === 'update' && target
					? { kind, target: { ...target }, input: { ...checked.interval } }
					: { kind: 'create', input: { ...checked.interval } };
		}
		publish({ pending, phase: 'confirming', message: '', failure: null, saved: false });
		return true;
	}

	/** 확인 전 취소만 허용한다. 이미 전송 중이면 삭제·저장을 취소했다고 표시하지 않는다. */
	function cancel() {
		if (state.phase === 'confirming') publish({ pending: null, phase: 'idle' });
	}

	/**
	 * 고정된 확인 내용으로 한 번만 변경한다. 연속 클릭은 차단하고 성공 후 목록만 재조회한다.
	 * 충돌·결과 불명·권한 거절 후에는 재조회 전 변경을 잠그고 이전 확인 내용을 폐기한다.
	 */
	async function confirm() {
		if (disposed || state.phase !== 'confirming' || !state.pending || !state.rules) return;
		const command = state.pending;
		++sequence;
		publish({ phase: 'mutating' });
		try {
			if (command.kind === 'create')
				await createDeadlineReminderRule(fetcher, command.input, state.rules);
			else if (command.kind === 'update')
				await updateDeadlineReminderRule(
					fetcher,
					command.target.id,
					command.target.revision,
					command.input,
					state.rules
				);
			else await deleteDeadlineReminderRule(fetcher, command.target.id, command.target.revision);
			if (disposed) return;
			publish({
				phase: 'idle',
				pending: null,
				saved: true,
				requiresRefresh: true,
				message: '변경이 저장되었습니다. 최신 목록을 확인하고 있습니다.'
			});
			await refresh();
		} catch (error) {
			if (disposed) return;
			const failure = describeReminderFailure(error, 'mutation');
			publish({
				phase: 'idle',
				pending: null,
				saved: false,
				failure: failure.kind,
				message: failure.message,
				requiresRefresh: !['invalid-interval', 'invalid-target'].includes(failure.kind)
			});
		}
	}

	/** 화면 퇴장 시 진행 중 응답을 무효화한다. 이미 보낸 변경을 취소하거나 다시 보내지 않는다. */
	function dispose() {
		disposed = true;
		++sequence;
	}
	return { subscribe: store.subscribe, refresh, prepare, cancel, confirm, dispose };
}
