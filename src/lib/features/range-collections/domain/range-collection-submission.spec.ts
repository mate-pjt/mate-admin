import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '$lib/api/api-error';
import { RangeContractError } from './range-collection-error';
import { expectedCoverageGroups } from '$lib/features/collection-coverage/domain/collection-coverage-query';
import {
	canConfirmRangePreview,
	createRangeSubmission,
	isKnownRangePreview,
	isRangeSubmissionLocked
} from './range-collection-submission';
import type { RangePreview, RangePreviewInput, RangeRequest } from './range-collection';

const key = '12345678-1234-1234-1234-123456789abc';
const now = Date.parse('2026-09-10T01:00:00Z');
afterEach(() => {
	vi.useRealTimers();
});
const input: RangePreviewInput = {
	selection: {
		windowStart: '2026-09-09T15:00:00Z',
		windowEndExclusive: '2026-09-09T15:30:00Z',
		expectedGroups: [expectedCoverageGroups()[0]]
	},
	mode: 'MISSING_ONLY',
	pageSize: 1000
};
function plan(): RangePreview {
	const interval = {
		group: input.selection.expectedGroups[0],
		start: input.selection.windowStart,
		endExclusive: input.selection.windowEndExclusive,
		reason: null,
		failureCount: null,
		nextEligibleAt: null,
		targetId: null,
		reservationStatus: null
	};
	return {
		normalizedSelection: structuredClone(input.selection),
		collectionProfile: { kind: 'known', value: 'LIST_ONLY' },
		expectedOperations: [{ kind: 'known', value: 'BID_NOTICE_LIST' }],
		mode: { kind: 'known', value: 'MISSING_ONLY' },
		pageSize: 1000,
		previewedAt: new Date(now).toISOString(),
		expiresAt: new Date(now + 120000).toISOString(),
		stateFingerprint: 'a'.repeat(64),
		summary: {
			selectedGroupDurationSeconds: 1800,
			acceptedGroupDurationSeconds: 1800,
			excludedGroupDurationSeconds: 0,
			conflictingGroupDurationSeconds: 0,
			selectedIntervalCount: 1,
			acceptedIntervalCount: 1,
			excludedIntervalCount: 0,
			conflictingIntervalCount: 0,
			targetCount: 1,
			selectionFullyScheduled: true
		},
		selectedIntervals: [{ ...interval, kind: { kind: 'known', value: 'SELECTED' } }],
		acceptedIntervals: [{ ...interval, kind: { kind: 'known', value: 'ACCEPTED' } }],
		excludedIntervals: [],
		conflictingIntervals: [],
		executableTargets: [input.selection],
		forceConfirmationRequired: false,
		noAction: false,
		operation: { kind: 'known', value: 'BID_NOTICE_LIST' },
		timeZone: 'Asia/Seoul',
		pollAfterSeconds: null
	};
}
function receipt(): RangeRequest {
	return {
		collectionProfile: { kind: 'known', value: 'LIST_ONLY' },
		expectedOperations: [{ kind: 'known', value: 'BID_NOTICE_LIST' }],
		requestId: '9007199254740993',
		requestKey: key,
		normalizedSelection: input.selection,
		mode: { kind: 'known', value: 'MISSING_ONLY' },
		pageSize: 1000,
		status: { kind: 'known', value: 'ACCEPTED' },
		terminal: false,
		activeTargetCount: 1,
		acceptedAt: new Date(now).toISOString(),
		actor: 'test-service',
		reason: '수동 확인',
		forceConfirmed: false,
		summary: plan().summary,
		operation: { kind: 'known', value: 'BID_NOTICE_LIST' },
		timeZone: 'Asia/Seoul',
		pollAfterSeconds: 5
	};
}
function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}
function setup(recovery: string | null = null) {
	const deps = {
		preview: vi.fn(async () => plan()),
		create: vi.fn(async () => receipt()),
		recover: vi.fn(async () => receipt()),
		recoveryKey: vi.fn(),
		changed: vi.fn(),
		uuid: vi.fn(() => key),
		now: vi.fn(() => now)
	};
	return { deps, controller: createRangeSubmission(deps, recovery) };
}

describe('details submission boundary', () => {
	it('keeps the fixed key and uncertain state when the receipt contract is mismatched', async () => {
		const { deps, controller } = setup();
		deps.create.mockRejectedValueOnce(new RangeContractError('request.input'));
		await controller.preview(input);
		await controller.submit('확인 필요', false);
		expect(controller.state).toMatchObject({
			phase: 'uncertain',
			requestKey: key,
			hasBody: true,
			receipt: null
		});
		expect(deps.create).toHaveBeenCalledTimes(1);
		expect(deps.uuid).toHaveBeenCalledTimes(1);
	});
	it('blocks mismatched or unsupported returned profiles before a create request', async () => {
		const { deps, controller } = setup();
		await controller.preview({ ...input, mode: 'FORCE', collectionProfile: 'LIST_WITH_DETAILS' });
		expect(controller.state.previewPhase).toBe('error');
		await controller.submit('상세 확인', true);
		expect(deps.create).not.toHaveBeenCalled();
		const unsupported = plan();
		unsupported.collectionProfile = { kind: 'unknown', raw: 'FUTURE' };
		expect(isKnownRangePreview(unsupported)).toBe(false);
		unsupported.collectionProfile = { kind: 'known', value: 'LIST_ONLY' };
		unsupported.expectedOperations = [{ kind: 'unknown', raw: 'FUTURE' }];
		expect(isKnownRangePreview(unsupported)).toBe(false);
	});
	it('freezes detail profile with the same body and key across a retry', async () => {
		const { deps, controller } = setup();
		const details = {
			...plan(),
			mode: { kind: 'known', value: 'FORCE' } as const,
			forceConfirmationRequired: true,
			collectionProfile: { kind: 'known', value: 'LIST_WITH_DETAILS' } as const,
			expectedOperations: (
				[
					'BID_NOTICE_LIST',
					'LICENSE_LIMIT',
					'PARTICIPATION_REGION',
					'BASE_AMOUNT',
					'BID_RESULT'
				] as const
			).map((value) => ({ kind: 'known' as const, value }))
		};
		deps.preview.mockResolvedValue(details);
		deps.create.mockRejectedValueOnce(new ApiError('timeout', 408));
		await controller.preview({ ...input, mode: 'FORCE', collectionProfile: 'LIST_WITH_DETAILS' });
		await controller.submit('상세 확인', true);
		await controller.retry();
		expect(deps.create).toHaveBeenCalledTimes(2);
		expect(deps.create.mock.calls[0]).toEqual(deps.create.mock.calls[1]);
		expect(deps.create).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({
				collectionProfile: 'LIST_WITH_DETAILS',
				forceConfirmed: true,
				mode: 'FORCE'
			})
		);
	});
});

describe('range submission lifecycle', () => {
	it('restores a terminated accepted receipt with the same key and no new POST', async () => {
		const { controller, deps } = setup(key);
		const ended = { ...receipt(), terminal: true, activeTargetCount: 0, pollAfterSeconds: null };
		deps.recover.mockResolvedValueOnce(ended);
		await controller.recover();
		expect(controller.state.phase).toBe('received');
		expect(controller.state.receipt).toEqual(ended);
		expect(deps.recover).toHaveBeenCalledWith(key);
		expect(deps.create).not.toHaveBeenCalled();
		expect(deps.uuid).not.toHaveBeenCalled();
	});
	it.each(['preview', 'create', 'recover'] as const)(
		'never-settling %s stops awaiting after 30 seconds without automatic requests',
		async (operation) => {
			vi.useFakeTimers();
			const { controller, deps } = setup(operation === 'recover' ? key : null);
			if (operation === 'create') await controller.preview(input);
			deps[operation].mockReturnValueOnce(new Promise<never>(() => {}));
			const running =
				operation === 'preview'
					? controller.preview(input)
					: operation === 'create'
						? controller.submit('사유', false)
						: controller.recover();
			await vi.advanceTimersByTimeAsync(29_999);
			expect(controller.state.waitTimedOut).toBe(false);
			await vi.advanceTimersByTimeAsync(1);
			await running;
			expect(controller.state.waitTimedOut).toBe(true);
			expect(vi.getTimerCount()).toBe(0);
			if (operation === 'preview') {
				expect(controller.state.previewPhase).toBe('error');
				expect(controller.state.phase).toBe('editing');
			} else {
				expect(controller.state.phase).toBe('uncertain');
				expect(controller.state.requestKey).toBe(key);
				expect(controller.state.error?.acceptance).toBe('unknown');
			}
			expect(deps[operation]).toHaveBeenCalledTimes(1);
		}
	);
	it.each(['resolve', 'reject'] as const)(
		'timed-out create then successful GET is not overwritten by late %s',
		async (outcome) => {
			vi.useFakeTimers();
			const { controller, deps } = setup();
			const late = deferred<RangeRequest>();
			deps.create.mockReturnValueOnce(late.promise);
			await controller.preview(input);
			const sending = controller.submit('사유', false);
			await vi.advanceTimersByTimeAsync(30_000);
			await sending;
			expect(controller.state.hasBody).toBe(true);
			await controller.recover();
			const received = controller.state.receipt;
			if (outcome === 'resolve') late.resolve({ ...receipt(), requestId: '999' });
			else late.reject(new ApiError('late', 409, 'NRC005'));
			await vi.runAllTimersAsync();
			expect(controller.state.phase).toBe('received');
			expect(controller.state.receipt).toBe(received);
			expect(deps.create).toHaveBeenCalledTimes(1);
			expect(deps.recover).toHaveBeenCalledTimes(1);
			expect(vi.getTimerCount()).toBe(0);
		}
	);
	it('timed-out preview cannot replace a newer preview with its late result', async () => {
		vi.useFakeTimers();
		const { controller, deps } = setup();
		const late = deferred<RangePreview>();
		deps.preview.mockReturnValueOnce(late.promise);
		const first = controller.preview(input);
		await vi.advanceTimersByTimeAsync(30_000);
		await first;
		await controller.preview(input);
		const newest = controller.state.preview;
		late.resolve({ ...plan(), stateFingerprint: 'b'.repeat(64) });
		await vi.runAllTimersAsync();
		expect(controller.state.preview).toBe(newest);
		expect(controller.state.previewPhase).toBe('ready');
	});
	it('multiple timed-out recovery promises consume late rejections without changing a later receipt', async () => {
		vi.useFakeTimers();
		const { controller, deps } = setup(key);
		const first = deferred<RangeRequest>();
		const second = deferred<RangeRequest>();
		const unhandled = vi.fn();
		process.on('unhandledRejection', unhandled);
		try {
			deps.recover.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
			const a = controller.recover();
			await vi.advanceTimersByTimeAsync(30_000);
			await a;
			const b = controller.recover();
			await vi.advanceTimersByTimeAsync(30_000);
			await b;
			expect(deps.recover).toHaveBeenCalledTimes(2);
			expect(deps.create).not.toHaveBeenCalled();
			await controller.recover();
			first.reject(new Error('late first'));
			second.reject(new Error('late second'));
			await vi.runAllTimersAsync();
			expect(unhandled).not.toHaveBeenCalled();
			expect(controller.state.phase).toBe('received');
			expect(deps.recover).toHaveBeenCalledTimes(3);
			expect(vi.getTimerCount()).toBe(0);
		} finally {
			process.off('unhandledRejection', unhandled);
		}
	});
	it.each(['preview', 'create', 'recover'] as const)(
		'dispose ends awaiting %s, clears timers and ignores late rejection',
		async (operation) => {
			vi.useFakeTimers();
			const { controller, deps } = setup(operation === 'recover' ? key : null);
			if (operation === 'create') await controller.preview(input);
			const late = deferred<never>();
			deps[operation].mockReturnValueOnce(late.promise);
			const running =
				operation === 'preview'
					? controller.preview(input)
					: operation === 'create'
						? controller.submit('사유', false)
						: controller.recover();
			expect(vi.getTimerCount()).toBe(1);
			const count = deps.changed.mock.calls.length;
			controller.dispose();
			await running;
			expect(vi.getTimerCount()).toBe(0);
			late.reject(new Error('late disposed rejection'));
			await vi.runAllTimersAsync();
			expect(deps.changed).toHaveBeenCalledTimes(count);
			expect(deps.recoveryKey).not.toHaveBeenCalledWith(null);
		}
	);
	it('does not issue any request on construction, including UUID-only reload', () => {
		const { controller, deps } = setup(key);
		expect(controller.state).toMatchObject({ phase: 'uncertain', hasBody: false, requestKey: key });
		expect(deps.preview).not.toHaveBeenCalled();
		expect(deps.create).not.toHaveBeenCalled();
		expect(deps.recover).not.toHaveBeenCalled();
	});
	it('ignores preview completion after input change or cancel without touching a request key', async () => {
		const { controller, deps } = setup();
		const pending = deferred<RangePreview>();
		deps.preview.mockReturnValueOnce(pending.promise);
		const running = controller.preview(input);
		controller.invalidatePreview();
		pending.resolve(plan());
		await running;
		expect(controller.state.previewPhase).toBe('idle');
		expect(controller.state.preview).toBeNull();
		expect(deps.recoveryKey).not.toHaveBeenCalled();
	});
	it('persists the recovery key before sending and removes it only after a receipt', async () => {
		const { controller, deps } = setup();
		await controller.preview(input);
		await controller.submit(' 수동 확인 ', false);
		expect(deps.create).toHaveBeenCalledExactlyOnceWith({
			...input,
			requestKey: key,
			reason: '수동 확인',
			forceConfirmed: false,
			preview: { previewedAt: plan().previewedAt, stateFingerprint: plan().stateFingerprint }
		});
		expect(deps.recoveryKey.mock.calls).toEqual([[key], [null]]);
		expect(deps.recoveryKey.mock.invocationCallOrder[0]).toBeLessThan(
			deps.create.mock.invocationCallOrder[0]
		);
		expect(controller.state.phase).toBe('received');
		expect(controller.state).not.toHaveProperty('body');
	});
	it('URL preparation failure is not-sent and makes no POST', async () => {
		const { controller, deps } = setup();
		deps.recoveryKey.mockImplementation(() => {
			throw new Error('history unavailable');
		});
		await controller.preview(input);
		await controller.submit('사유', false);
		expect(deps.create).not.toHaveBeenCalled();
		expect(controller.state.phase).toBe('editing');
		expect(controller.state.error?.acceptance).toBe('not-sent');
		expect(controller.state.hasBody).toBe(false);
	});
	it('does not drop a sent key on duplicate click, preview cancellation or new-request action', async () => {
		const { controller, deps } = setup();
		const pending = deferred<RangeRequest>();
		deps.create.mockReturnValueOnce(pending.promise);
		await controller.preview(input);
		const running = controller.submit('사유', false);
		controller.invalidatePreview();
		controller.startNew();
		await controller.preview(input);
		await controller.submit('다른 사유', false);
		await controller.recover();
		await controller.retry();
		expect(controller.state.phase).toBe('sending');
		expect(controller.state.requestKey).toBe(key);
		expect(deps.create).toHaveBeenCalledTimes(1);
		expect(deps.uuid).toHaveBeenCalledTimes(1);
		expect(deps.preview).toHaveBeenCalledTimes(1);
		pending.reject(new Error('response lost'));
		await running;
		expect(controller.state.phase).toBe('uncertain');
		expect(isRangeSubmissionLocked(controller.state)).toBe(true);
	});
	it.each([408, 503, 202])(
		'keeps ambiguous %s errors without automatic retry or new UUID',
		async (status) => {
			const { controller, deps } = setup();
			deps.create.mockRejectedValueOnce(new ApiError('unreadable', status));
			await controller.preview(input);
			await controller.submit('사유', false);
			await Promise.resolve();
			expect(controller.state.phase).toBe('uncertain');
			expect(deps.create).toHaveBeenCalledTimes(1);
			expect(deps.uuid).toHaveBeenCalledTimes(1);
			expect(deps.recoveryKey.mock.calls).toEqual([[key]]);
		}
	);
	it('explicit retry sends identical fixed body even after preview expiry and never makes a new UUID', async () => {
		const { controller, deps } = setup();
		deps.create.mockRejectedValueOnce(new Error('lost'));
		await controller.preview(input);
		await controller.submit('사유', false);
		deps.now.mockReturnValue(now + 999999);
		controller.invalidatePreview();
		await controller.submit('바뀐 사유', false);
		await controller.retry();
		expect(deps.create).toHaveBeenCalledTimes(2);
		expect(deps.create.mock.calls[0]).toEqual(deps.create.mock.calls[1]);
		expect(deps.uuid).toHaveBeenCalledTimes(1);
		expect(controller.state.phase).toBe('received');
	});
	it.each([
		['NRC004', 409],
		['NRC005', 409],
		[undefined, 403]
	] as const)(
		'retry rejection %s cannot erase uncertainty of the previous transmission',
		async (code, status) => {
			const { controller, deps } = setup();
			deps.create
				.mockRejectedValueOnce(new Error('lost'))
				.mockRejectedValueOnce(new ApiError('rejected', status, code));
			await controller.preview(input);
			await controller.submit('사유', false);
			await controller.retry();
			expect(controller.state.phase).toBe('uncertain');
			expect(controller.state.error?.acceptance).toBe('unknown');
			expect(isRangeSubmissionLocked(controller.state)).toBe(true);
			expect(deps.recoveryKey.mock.calls).toEqual([[key]]);
		}
	);
	it('manual recovery is one at a time and 404 stays uncertain without reconstructing a body', async () => {
		const { controller, deps } = setup(key);
		const pending = deferred<RangeRequest>();
		deps.recover.mockReturnValueOnce(pending.promise);
		const running = controller.recover();
		await controller.recover();
		await controller.retry();
		await controller.submit('추측', false);
		expect(deps.recover).toHaveBeenCalledTimes(1);
		expect(deps.create).not.toHaveBeenCalled();
		pending.reject(new ApiError('not found', 404, 'NRC009'));
		await running;
		expect(controller.state.phase).toBe('uncertain');
		expect(controller.state.error?.acceptance).toBe('unknown');
		expect(deps.recoveryKey).not.toHaveBeenCalled();
	});
	it('recovery can resolve the key with a receipt and unlock a new explicit request', async () => {
		const { controller, deps } = setup(key);
		await controller.recover();
		expect(controller.state.phase).toBe('received');
		expect(deps.recoveryKey).toHaveBeenCalledWith(null);
		controller.startNew();
		expect(controller.state).toMatchObject({
			phase: 'editing',
			requestKey: null,
			hasBody: false,
			preview: null
		});
	});
	it('known first-transmission rejection permits explicit new input but not implicit retry', async () => {
		const { controller, deps } = setup();
		deps.create.mockRejectedValueOnce(new ApiError('expired', 409, 'NRC004'));
		await controller.preview(input);
		await controller.submit('사유', false);
		await controller.retry();
		expect(controller.state.phase).toBe('rejected');
		expect(deps.create).toHaveBeenCalledTimes(1);
		controller.startNew();
		expect(controller.state.phase).toBe('editing');
		expect(controller.state.preview).toBeNull();
	});
	it('disposed instances do not publish late results or clear the recovery URL', async () => {
		const { controller, deps } = setup();
		const pending = deferred<RangeRequest>();
		deps.create.mockReturnValueOnce(pending.promise);
		await controller.preview(input);
		const running = controller.submit('사유', false);
		controller.dispose();
		const changes = deps.changed.mock.calls.length;
		pending.resolve(receipt());
		await running;
		expect(deps.changed).toHaveBeenCalledTimes(changes);
		expect(deps.recoveryKey.mock.calls).toEqual([[key]]);
	});
	it('expired plans and empty reasons never send', async () => {
		const { controller, deps } = setup();
		await controller.preview(input);
		await controller.submit('', false);
		deps.now.mockReturnValue(now + 120000);
		await controller.submit('사유', false);
		expect(deps.create).not.toHaveBeenCalled();
		expect(controller.state.error?.acceptance).toBe('not-sent');
	});
	it.each(['operation', 'mode', 'kind', 'reason', 'reservation'])(
		'unknown %s prevents confirmation',
		(field) => {
			const value = plan();
			const unknown = { kind: 'unknown' as const, raw: 'FUTURE' };
			if (field === 'operation') value.operation = unknown;
			if (field === 'mode') value.mode = unknown;
			if (field === 'kind') value.acceptedIntervals[0].kind = unknown;
			if (field === 'reason') value.acceptedIntervals[0].reason = unknown;
			if (field === 'reservation') value.acceptedIntervals[0].reservationStatus = unknown;
			expect(isKnownRangePreview(value)).toBe(false);
			expect(canConfirmRangePreview(value, now)).toBe(false);
		}
	);
	it('only MISSING_ONLY certified NO_ACTION may confirm a zero-target plan', () => {
		const value = plan();
		value.summary.targetCount = 0;
		expect(canConfirmRangePreview(value, now)).toBe(false);
		value.noAction = true;
		expect(canConfirmRangePreview(value, now)).toBe(true);
		value.mode = { kind: 'known', value: 'FORCE' };
		expect(canConfirmRangePreview(value, now)).toBe(false);
	});
});
