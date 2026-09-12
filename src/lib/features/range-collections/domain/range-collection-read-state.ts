import { toRangeError, type RangeError } from './range-collection-error';

export interface RangeReadState<T> {
	phase: 'idle' | 'loading' | 'ready' | 'error';
	data: T | null;
	error: RangeError | null;
	waitTimedOut: boolean;
}
export function initialRangeReadState<T>(): RangeReadState<T> {
	return { phase: 'idle', data: null, error: null, waitTimedOut: false };
}
/** 읽기 상태만 관리한다. 페이지 변경·오류가 접수 controller나 고정 본문을 변경하지 않는다. */
export function createRangeReader<T>(changed: (state: RangeReadState<T>) => void) {
	let state = initialRangeReadState<T>();
	let active = true;
	let generation = 0;
	let currentKey: string | null = null;
	let cancel: (() => void) | null = null;
	/** 새 조회 상태를 전달하고 이전 페이지를 현재 페이지처럼 남기지 않는다. */
	function update(value: RangeReadState<T>) {
		state = value;
		if (active) changed(state);
	}
	/** 같은 조회 중 중복 클릭은 무시하고 다른 context는 이전 결과만 무효화한다. HTTP 취소는 보장하지 않는다. */
	async function load(key: string, read: () => Promise<T>) {
		if (!active || (state.phase === 'loading' && key === currentKey)) return;
		const token = ++generation;
		cancel?.();
		currentKey = key;
		update({ phase: 'loading', data: null, error: null, waitTimedOut: false });
		let timedOut = false;
		try {
			const data = await new Promise<T>((resolve, reject) => {
				let settled = false;
				/** 최초 settle만 허용하고 타이머·취소 콜백을 정리한다. 늦은 reject도 처리한다. */
				function finish(action: () => void) {
					if (settled) return;
					settled = true;
					clearTimeout(timer);
					if (cancel === stop) cancel = null;
					action();
				}
				const stop = () => finish(() => reject(new Error('조회 context 종료')));
				cancel = stop;
				const timer = setTimeout(() => {
					timedOut = true;
					finish(() => reject(new Error('조회 응답 대기 종료')));
				}, 30_000);
				try {
					read().then(
						(value) => finish(() => resolve(value)),
						(error) => finish(() => reject(error))
					);
				} catch (error) {
					finish(() => reject(error));
				}
			});
			if (active && token === generation)
				update({ phase: 'ready', data, error: null, waitTimedOut: false });
		} catch (error) {
			if (active && token === generation)
				update({
					phase: 'error',
					data: null,
					error: toRangeError(error, 'read'),
					waitTimedOut: timedOut
				});
		}
	}
	/** 화면 종료 시 await와 타이머를 종료하되 이후의 HTTP 성공·거절은 화면에 반영하지 않는다. */
	function dispose() {
		active = false;
		generation++;
		cancel?.();
	}
	return {
		get state() {
			return state;
		},
		load,
		dispose
	};
}
/** PageLoad의 한 번 읽기에도 같은 대기 상한을 적용하고 결과 뒤 자원을 정리한다. */
export async function readRangeOnce<T>(read: () => Promise<T>): Promise<RangeReadState<T>> {
	const reader = createRangeReader<T>(() => {});
	try {
		await reader.load('page', read);
		return reader.state;
	} finally {
		reader.dispose();
	}
}
