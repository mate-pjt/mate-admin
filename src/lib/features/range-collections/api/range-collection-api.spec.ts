import { afterEach, describe, expect, it, vi } from 'vitest';
import { setCsrfToken } from '$lib/api/http-client';
import { ApiError } from '$lib/api/api-error';
import { expectedCoverageGroups } from '$lib/features/collection-coverage/domain/collection-coverage-query';
import {
	createRangeCollection,
	getRangeRequestByKey,
	getRangeRequestDetail,
	getRangeRequests,
	previewRangeCollection
} from './range-collection-api';
import {
	parseRangePreview,
	parseRangeRequest,
	parseRangeRequestDetail,
	parseRangeRequestPage
} from './range-collection-parser';
import { toRangePreview, toRangeRequest, toRangeRequestDetail } from './range-collection-mapper';
import { RangeContractError, RangeInputError } from '../domain/range-collection-error';
import { isKnownRangeRequestTerminal, type RangeCreateInput } from '../domain/range-collection';
import type {
	RangeIntervalDto,
	RangePreviewDto,
	RangeRequestDetailDto,
	RangeRequestDto
} from './range-collection-dto';

const group = expectedCoverageGroups('CONSTRUCTION')[0];
const selection = {
	windowStart: '2026-09-09T15:00:00Z',
	windowEndExclusive: '2026-09-09T15:30:00Z',
	expectedGroups: [group]
};
const key = '12345678-1234-1234-1234-123456789abc';
const requestId = '9007199254740993';
const confirmed = '2026-09-10T01:00:00.123456789Z';
const at = (minutes: number) =>
	new Date(Date.parse(selection.windowStart) + minutes * 60_000).toISOString();

describe('collection profile response contract', () => {
	const constructionDetails = [
		'BID_NOTICE_LIST',
		'LICENSE_LIMIT',
		'PARTICIPATION_REGION',
		'BASE_AMOUNT',
		'BID_RESULT'
	];
	it('accepts only the simultaneous legacy omission and rejects partial/null fields', () => {
		const legacy = { ...request() } as Record<string, unknown>;
		delete legacy.collectionProfile;
		delete legacy.expectedOperations;
		expect(parseRangeRequest(legacy).collectionProfile).toBe('LIST_ONLY');
		expect(parseRangeRequest(legacy).expectedOperations).toEqual(['BID_NOTICE_LIST']);
		for (const patch of [
			{ collectionProfile: 'LIST_ONLY' },
			{ expectedOperations: ['BID_NOTICE_LIST'] },
			{ collectionProfile: null, expectedOperations: null }
		]) {
			expect(() => parseRangeRequest({ ...legacy, ...patch })).toThrow(RangeContractError);
		}
	});
	it('retains FORCE details as a plan and rejects missing operations or MISSING_ONLY details', () => {
		const dto = {
			...request(),
			mode: 'FORCE',
			forceConfirmed: true,
			collectionProfile: 'LIST_WITH_DETAILS',
			expectedOperations: constructionDetails
		};
		const mapped = toRangeRequest(parseRangeRequest(dto));
		expect(mapped.collectionProfile).toEqual({ kind: 'known', value: 'LIST_WITH_DETAILS' });
		expect(mapped.expectedOperations.map((operation) => operation.kind)).toEqual(
			Array(5).fill('known')
		);
		expect(() => parseRangeRequest({ ...dto, expectedOperations: ['BID_NOTICE_LIST'] })).toThrow(
			RangeContractError
		);
		expect(() =>
			parseRangeRequest({ ...dto, mode: 'MISSING_ONLY', forceConfirmed: false })
		).toThrow(RangeContractError);
		expect(() =>
			parseRangeRequest({ ...dto, expectedOperations: [...constructionDetails, 'BID_RESULT'] })
		).toThrow(RangeContractError);
	});
	it('preserves unsupported profile and operation without mapping them to success', () => {
		const dto = {
			...preview(),
			collectionProfile: 'FUTURE',
			expectedOperations: ['FUTURE_OPERATION']
		};
		const mapped = toRangePreview(parseRangePreview(dto));
		expect(mapped.collectionProfile).toEqual({ kind: 'unknown', raw: 'FUTURE' });
		expect(mapped.expectedOperations).toEqual([{ kind: 'unknown', raw: 'FUTURE_OPERATION' }]);
	});
	it('requires purchase items for goods or service details and preserves exact operation order', () => {
		for (const business of ['GOODS', 'SERVICE'] as const) {
			const dto = {
				...request(),
				mode: 'FORCE',
				forceConfirmed: true,
				collectionProfile: 'LIST_WITH_DETAILS',
				normalizedSelection: {
					...selection,
					expectedGroups: [expectedCoverageGroups(business)[0]]
				},
				expectedOperations: [...constructionDetails.slice(0, -1), 'PURCHASE_ITEM', 'BID_RESULT']
			};
			expect(parseRangeRequest(dto).expectedOperations).toEqual(dto.expectedOperations);
			expect(() => parseRangeRequest({ ...dto, expectedOperations: constructionDetails })).toThrow(
				RangeContractError
			);
		}
	});
});
function interval(
	from: number,
	to: number,
	kind: string,
	changes: Partial<RangeIntervalDto> = {}
): RangeIntervalDto {
	return {
		group,
		start: at(from),
		endExclusive: at(to),
		kind,
		reason: null,
		failureCount: null,
		nextEligibleAt: null,
		targetId: null,
		reservationStatus: null,
		...changes
	};
}
function preview(): RangePreviewDto {
	return {
		collectionProfile: 'LIST_ONLY',
		expectedOperations: ['BID_NOTICE_LIST'],
		previewedAt: confirmed,
		expiresAt: '2026-09-10T01:02:00.123456789Z',
		stateFingerprint: 'a'.repeat(64),
		normalizedSelection: structuredClone(selection),
		mode: 'MISSING_ONLY',
		pageSize: 1000,
		summary: {
			selectedGroupDurationSeconds: 1800,
			acceptedGroupDurationSeconds: 600,
			excludedGroupDurationSeconds: 600,
			conflictingGroupDurationSeconds: 600,
			selectedIntervalCount: 1,
			acceptedIntervalCount: 1,
			excludedIntervalCount: 1,
			conflictingIntervalCount: 1,
			targetCount: 1,
			selectionFullyScheduled: false
		},
		selectedIntervals: [interval(0, 30, 'SELECTED')],
		acceptedIntervals: [interval(0, 10, 'ACCEPTED')],
		executableTargets: [
			{ windowStart: at(0), windowEndExclusive: at(10), expectedGroups: [group] }
		],
		excludedIntervals: [interval(10, 20, 'EXCLUDED', { reason: 'ALREADY_VERIFIED' })],
		conflictingIntervals: [
			interval(20, 30, 'CONFLICTING', {
				reason: 'RESERVED',
				targetId: '9223372036854775807',
				reservationStatus: 'HELD'
			})
		],
		forceConfirmationRequired: false,
		noAction: false,
		operation: 'BID_NOTICE_LIST',
		timeZone: 'Asia/Seoul',
		pollAfterSeconds: null
	};
}
function noActionPreview(): RangePreviewDto {
	const result = preview();
	return {
		...result,
		noAction: true,
		acceptedIntervals: [],
		executableTargets: [],
		conflictingIntervals: [],
		excludedIntervals: [interval(0, 30, 'EXCLUDED', { reason: 'ALREADY_VERIFIED' })],
		summary: {
			...result.summary,
			acceptedGroupDurationSeconds: 0,
			excludedGroupDurationSeconds: 1800,
			conflictingGroupDurationSeconds: 0,
			acceptedIntervalCount: 0,
			conflictingIntervalCount: 0,
			targetCount: 0
		}
	};
}
function request(noAction = false): RangeRequestDto {
	return {
		collectionProfile: 'LIST_ONLY',
		expectedOperations: ['BID_NOTICE_LIST'],
		requestId,
		requestKey: key,
		status: noAction ? 'NO_ACTION' : 'ACCEPTED',
		terminal: noAction,
		activeTargetCount: noAction ? 0 : 1,
		acceptedAt: confirmed,
		actor: 'service-principal',
		normalizedSelection: structuredClone(selection),
		mode: 'MISSING_ONLY',
		pageSize: 1000,
		reason: '확인 필요',
		forceConfirmed: false,
		summary: (noAction ? noActionPreview() : preview()).summary,
		operation: 'BID_NOTICE_LIST',
		timeZone: 'Asia/Seoul',
		pollAfterSeconds: noAction ? null : 5
	};
}
function detail(): RangeRequestDetailDto {
	const plan = preview();
	return {
		request: request(),
		targets: {
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			items: [
				{
					...plan.executableTargets[0],
					targetId: '9223372036854775807',
					status: 'QUEUED',
					queueDeadlineAt: '2026-09-17T01:00:00.123456789Z',
					terminal: false,
					attemptId: null,
					runId: null
				}
			]
		},
		intervals: {
			page: 0,
			size: 20,
			totalElements: 4,
			totalPages: 1,
			items: [
				...plan.selectedIntervals,
				...plan.acceptedIntervals,
				...plan.excludedIntervals,
				...plan.conflictingIntervals
			]
		}
	};
}

describe('actual operation observations', () => {
	const observation = {
		operation: 'BID_NOTICE_LIST',
		status: 'COMPLETED',
		sourcePayloadCount: 2,
		pendingPayloadCount: 0,
		processedPayloadCount: 1,
		partiallyProcessedPayloadCount: 1,
		failedPayloadCount: 0,
		itemCount: 28,
		failedItemCount: 1
	};
	function observed() {
		const dto = detail();
		Object.assign(dto.targets.items[0], {
			status: 'RUNNING',
			attemptId: '3',
			runId: 42,
			operations: [{ ...observation }]
		});
		return dto;
	}
	it('preserves actual counts and absent/null as unavailable', () => {
		expect(
			toRangeRequestDetail(parseRangeRequestDetail(observed())).targets.items[0].operations?.[0]
		).toMatchObject({
			itemCount: 28,
			failedItemCount: 1,
			status: { kind: 'known', value: 'COMPLETED' }
		});
		for (const value of [undefined, null]) {
			const dto = detail();
			if (value === undefined) delete dto.targets.items[0].operations;
			else dto.targets.items[0].operations = value;
			expect(
				toRangeRequestDetail(parseRangeRequestDetail(dto)).targets.items[0].operations
			).toBeNull();
		}
	});
	it('keeps future states neutral without manufacturing success', () => {
		const dto = observed();
		dto.targets.items[0].operations![0].status = 'FUTURE';
		expect(
			toRangeRequestDetail(parseRangeRequestDetail(dto)).targets.items[0].operations![0].status
		).toEqual({ kind: 'unknown', raw: 'FUTURE' });
	});
	it.each([
		{ itemCount: -1 },
		{ itemCount: '28' },
		{ failedItemCount: 29 },
		{ pendingPayloadCount: 1 },
		{ sourcePayloadCount: Number.MAX_SAFE_INTEGER + 1 },
		{ processedPayloadCount: undefined }
	])('rejects invalid actual counts %j', (update) => {
		const dto = observed();
		Object.assign(dto.targets.items[0].operations![0], update);
		expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
	});
	it('rejects empty, duplicate, wrong operation set and missing run', () => {
		for (const operations of [
			[],
			[observation, observation],
			[{ ...observation, operation: 'LICENSE_LIMIT' }]
		]) {
			const dto = observed();
			dto.targets.items[0].operations = operations;
			expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
		}
		const dto = detail();
		dto.targets.items[0].operations = [observation];
		expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
	});
});
function body(): RangeCreateInput {
	return {
		selection: structuredClone(selection),
		mode: 'MISSING_ONLY',
		pageSize: 1000,
		requestKey: key,
		reason: ' 확인 필요 ',
		forceConfirmed: false,
		preview: { previewedAt: '2020-01-01T00:00:00Z', stateFingerprint: 'a'.repeat(64) }
	};
}
function respond(data: unknown, status = 200) {
	return vi
		.fn<typeof fetch>()
		.mockResolvedValue(new Response(JSON.stringify({ isSuccess: true, data }), { status }));
}
afterEach(() => setCsrfToken(null));

describe('range preview and persisted receipt contract', () => {
	it('preserves original selection, partial acceptance, target and conflicting reservation separately', () => {
		const dto = parseRangePreview(preview());
		const result = toRangePreview(dto);
		expect(result.summary.selectionFullyScheduled).toBe(false);
		expect(result.normalizedSelection.windowEndExclusive).toBe(selection.windowEndExclusive);
		expect(result.executableTargets[0].windowEndExclusive).toBe(at(10));
		expect(result.conflictingIntervals[0].targetId).toBe('9223372036854775807');
		expect(result.previewedAt).toBe(confirmed);
		expect(result.acceptedIntervals[0].failureCount).toBeNull();
	});
	it('preserves complete no-action certification without pretending all intervals were scheduled', () => {
		expect(parseRangePreview(noActionPreview()).noAction).toBe(true);
		const result = toRangeRequest(parseRangeRequest(request(true)));
		expect(result.summary.targetCount).toBe(0);
		expect(result.summary.selectionFullyScheduled).toBe(false);
		expect(isKnownRangeRequestTerminal(result)).toBe(true);
		expect(isKnownRangeRequestTerminal(toRangeRequest(parseRangeRequest(request())))).toBe(false);
	});
	it('accepts a zero-target blocked preview without claiming NO_ACTION', () => {
		const dto = noActionPreview();
		dto.noAction = false;
		dto.excludedIntervals[0] = interval(0, 30, 'EXCLUDED', {
			reason: 'BACKOFF',
			failureCount: 1,
			nextEligibleAt: '2026-09-10T01:10:00Z'
		});
		expect(parseRangePreview(dto).noAction).toBe(false);
	});
	it.each(['FORCE', 'conflicting', 'target', 'terminal', 'poll'])(
		'rejects NO_ACTION contradiction: %s',
		(condition) => {
			const dto = request(true);
			if (condition === 'FORCE') {
				dto.mode = 'FORCE';
				dto.forceConfirmed = true;
			}
			if (condition === 'conflicting') {
				dto.summary.conflictingGroupDurationSeconds = 1800;
				dto.summary.conflictingIntervalCount = 1;
				dto.summary.excludedGroupDurationSeconds = 0;
				dto.summary.excludedIntervalCount = 0;
			}
			if (condition === 'target') dto.summary = preview().summary;
			if (condition === 'terminal') dto.terminal = false;
			if (condition === 'poll') dto.pollAfterSeconds = 5;
			expect(() => parseRangeRequest(dto)).toThrow(RangeContractError);
		}
	);
	it('does not claim unknown request, target, operation or interval enums are completed', () => {
		const dto = detail();
		dto.request.status = 'FUTURE_REQUEST';
		dto.request.terminal = true;
		dto.targets.items[0].status = 'FUTURE_TARGET';
		dto.targets.items[0].attemptId = requestId;
		dto.targets.items[0].runId = 42;
		dto.intervals.items[2].reason = 'FUTURE_REASON';
		const result = toRangeRequestDetail(parseRangeRequestDetail(dto));
		expect(result.request.status).toEqual({ kind: 'unknown', raw: 'FUTURE_REQUEST' });
		expect(result.request.terminal).toBe(true);
		expect(isKnownRangeRequestTerminal(result.request)).toBe(false);
		expect(result.targets.items[0].status.kind).toBe('unknown');
		expect(result.targets.items[0].runId).toBe('42');
		expect(result.intervals.items[2].reason).toEqual({ kind: 'unknown', raw: 'FUTURE_REASON' });
		const noAction = request(true);
		noAction.operation = 'FUTURE_OPERATION';
		expect(isKnownRangeRequestTerminal(toRangeRequest(parseRangeRequest(noAction)))).toBe(false);
	});
	it.each([
		'summary',
		'gap',
		'overlap',
		'outside',
		'wrong-group',
		'wrong-kind',
		'wrong-target',
		'duplicate-group',
		'duplicate-target',
		'null',
		'unsafe-count',
		'ten-digits',
		'expired-order'
	])('rejects malformed complete preview: %s', (condition) => {
		const dto = preview();
		if (condition === 'summary') dto.summary.acceptedGroupDurationSeconds++;
		if (condition === 'gap') dto.acceptedIntervals[0].endExclusive = at(9);
		if (condition === 'overlap') dto.acceptedIntervals[0].endExclusive = at(11);
		if (condition === 'outside') dto.acceptedIntervals[0].start = at(-1);
		if (condition === 'wrong-group')
			dto.acceptedIntervals[0].group = expectedCoverageGroups('GOODS')[0];
		if (condition === 'wrong-kind') dto.acceptedIntervals[0].kind = 'SELECTED';
		if (condition === 'wrong-target') dto.executableTargets[0].windowEndExclusive = at(9);
		if (condition === 'duplicate-group') dto.normalizedSelection.expectedGroups.push(group);
		if (condition === 'duplicate-target') dto.executableTargets.push(dto.executableTargets[0]);
		if (condition === 'null') Object.assign(dto.acceptedIntervals[0], { failureCount: undefined });
		if (condition === 'unsafe-count')
			dto.summary.selectedGroupDurationSeconds = Number.MAX_SAFE_INTEGER + 1;
		if (condition === 'ten-digits') dto.previewedAt = '2026-09-10T01:00:00.1234567890Z';
		if (condition === 'expired-order') dto.expiresAt = dto.previewedAt;
		expect(() => parseRangePreview(dto)).toThrow(RangeContractError);
	});
	it('rejects a gap and overlap even when duration totals and executable target mapping remain unchanged', () => {
		const dto = preview();
		dto.acceptedIntervals[0].start = at(1);
		dto.acceptedIntervals[0].endExclusive = at(11);
		dto.executableTargets[0].windowStart = at(1);
		dto.executableTargets[0].windowEndExclusive = at(11);
		expect(() => parseRangePreview(dto)).toThrow('preview.partition');
	});
	it('compares nanosecond TTL precisely and preserves unknown preview operation, kind and mode on direct reads', () => {
		const dto = preview();
		dto.expiresAt = '2026-09-10T01:02:00.123456788Z';
		expect(() => parseRangePreview(dto)).toThrow(RangeContractError);
		const future = preview();
		future.operation = 'FUTURE_OPERATION';
		future.mode = 'FUTURE_MODE';
		future.acceptedIntervals[0].kind = 'FUTURE_KIND';
		const result = toRangePreview(parseRangePreview(future));
		expect(result.mode.kind).toBe('unknown');
		expect(result.operation.kind).toBe('unknown');
		expect(result.acceptedIntervals[0].kind.kind).toBe('unknown');
	});
	it('rejects whole preview interval and target limits without silently truncating', () => {
		const dto = preview();
		Object.assign(dto, { selectedIntervals: Array(10_001).fill(null) });
		expect(() => parseRangePreview(dto)).toThrow(RangeContractError);
		const other = preview();
		other.executableTargets = Array(1001).fill(other.executableTargets[0]);
		expect(() => parseRangePreview(other)).toThrow(RangeContractError);
	});
	it('keeps exact large IDs and null attempt/run in persisted queued targets', () => {
		const result = toRangeRequestDetail(parseRangeRequestDetail(detail()));
		expect(result.request.requestId).toBe(requestId);
		expect(result.targets.items[0]).toMatchObject({
			targetId: '9223372036854775807',
			attemptId: null,
			runId: null,
			terminal: false,
			status: { kind: 'known', value: 'QUEUED' }
		});
	});
	it('preserves ACCEPTED after processing ends without treating it as collection success', () => {
		const dto = request();
		Object.assign(dto, { activeTargetCount: 0, terminal: true, pollAfterSeconds: null });
		const result = toRangeRequest(parseRangeRequest(dto));
		expect(result.status).toEqual({ kind: 'known', value: 'ACCEPTED' });
		expect(result.activeTargetCount).toBe(0);
		expect(isKnownRangeRequestTerminal(result)).toBe(true);
	});
	it.each([undefined, null, '1', -1, 0.5, Number.MAX_SAFE_INTEGER + 1, 2])(
		'rejects invalid active target count %s',
		(count) => {
			expect(() => parseRangeRequest({ ...request(), activeTargetCount: count })).toThrow(
				RangeContractError
			);
		}
	);
	it.each([
		{ activeTargetCount: 0, terminal: false, pollAfterSeconds: null },
		{ activeTargetCount: 1, terminal: true, pollAfterSeconds: null },
		{ activeTargetCount: 0, terminal: true, pollAfterSeconds: 5 }
	])('rejects contradictory known request termination %j', (fields) => {
		expect(() => parseRangeRequest({ ...request(), ...fields })).toThrow(RangeContractError);
	});
	it.each([
		['RETRY_WAIT', false, requestId, 42],
		['SUCCEEDED', true, requestId, 42],
		['NEEDS_REVIEW', true, null, null],
		['NEEDS_REVIEW', true, requestId, null],
		['NEEDS_REVIEW', true, requestId, 42]
	] as const)(
		'preserves actual %s bindings and terminal=%s',
		(status, terminal, attemptId, runId) => {
			const dto = detail();
			Object.assign(dto.targets.items[0], { status, terminal, attemptId, runId });
			Object.assign(dto.request, {
				activeTargetCount: terminal ? 0 : 1,
				terminal,
				pollAfterSeconds: terminal ? null : 5
			});
			const result = toRangeRequestDetail(parseRangeRequestDetail(dto));
			expect(result.targets.items[0]).toMatchObject({
				status: { kind: 'known', value: status },
				terminal,
				attemptId,
				runId: runId === null ? null : String(runId)
			});
		}
	);
	it.each([
		['RETRY_WAIT', true, requestId, 42],
		['RETRY_WAIT', false, null, 42],
		['SUCCEEDED', false, requestId, 42],
		['SUCCEEDED', true, requestId, null],
		['NEEDS_REVIEW', false, null, null],
		['NEEDS_REVIEW', true, null, 42]
	] as const)(
		'rejects inconsistent %s binding/terminal=%s',
		(status, terminal, attemptId, runId) => {
			const dto = detail();
			Object.assign(dto.targets.items[0], { status, terminal, attemptId, runId });
			expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
		}
	);
	it('keeps the server active count when the current target page is empty', () => {
		const dto = detail();
		Object.assign(dto.targets, { page: 1, size: 1, totalPages: 1, items: [] });
		expect(toRangeRequestDetail(parseRangeRequestDetail(dto)).request.activeTargetCount).toBe(1);
	});
	it('rejects visible known targets contradicting the server-wide active count', () => {
		const dto = detail();
		Object.assign(dto.request, { activeTargetCount: 0, terminal: true, pollAfterSeconds: null });
		expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
		const ended = detail();
		Object.assign(ended.targets.items[0], { status: 'NEEDS_REVIEW', terminal: true });
		expect(() => parseRangeRequestDetail(ended)).toThrow(RangeContractError);
	});
	it('accepts a prepared QUEUED target without inventing a PREPARED target status', () => {
		const dto = detail();
		dto.targets.items[0].attemptId = '9223372036854775807';
		const result = toRangeRequestDetail(parseRangeRequestDetail(dto));
		expect(result.targets.items[0]).toMatchObject({
			attemptId: '9223372036854775807',
			runId: null,
			terminal: false,
			status: { kind: 'known', value: 'QUEUED' }
		});
	});
	it('preserves actual RUNNING bindings and the ACCEPTED request independently', () => {
		const dto = detail();
		Object.assign(dto.targets.items[0], {
			status: 'RUNNING',
			attemptId: '9223372036854775807',
			runId: Number.MAX_SAFE_INTEGER
		});
		const result = toRangeRequestDetail(parseRangeRequestDetail(dto));
		expect(result.targets.items[0]).toMatchObject({
			attemptId: '9223372036854775807',
			runId: '9007199254740991',
			terminal: false,
			status: { kind: 'known', value: 'RUNNING' }
		});
		expect(result.request.status).toEqual({ kind: 'known', value: 'ACCEPTED' });
		expect(result.request.terminal).toBe(false);
	});
	it.each([
		{ attemptId: null },
		{ runId: null },
		{ terminal: true },
		{ attemptId: 42 },
		{ attemptId: '9223372036854775808' },
		{ runId: '42' },
		{ runId: 0 },
		{ runId: Number.MAX_SAFE_INTEGER + 1 }
	])('rejects contradictory or imprecise RUNNING bindings: %j', (override) => {
		const dto = detail();
		Object.assign(dto.targets.items[0], {
			status: 'RUNNING',
			attemptId: requestId,
			runId: 42,
			...override
		});
		expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
	});
	it.each([
		'number-id',
		'overflow-id',
		'unsafe-run',
		'queued-run',
		'queued-terminal',
		'missing-null',
		'total',
		'page',
		'duplicate',
		'scope',
		'queue-deadline'
	])('rejects persisted contract contradiction: %s', (condition) => {
		const dto = detail();
		if (condition === 'number-id') Object.assign(dto.request, { requestId: 42 });
		if (condition === 'overflow-id') dto.request.requestId = '9223372036854775808';
		if (condition === 'unsafe-run') {
			dto.targets.items[0].status = 'FUTURE_TARGET';
			dto.targets.items[0].runId = Number.MAX_SAFE_INTEGER + 1;
		}
		if (condition === 'queued-run') dto.targets.items[0].runId = 42;
		if (condition === 'queued-terminal') dto.targets.items[0].terminal = true;
		if (condition === 'missing-null') Object.assign(dto.targets.items[0], { attemptId: undefined });
		if (condition === 'total') dto.intervals.totalElements = 5;
		if (condition === 'page') dto.targets.totalPages = 2;
		if (condition === 'duplicate') dto.intervals.items[1] = dto.intervals.items[2];
		if (condition === 'scope') dto.targets.items[0].windowStart = at(-1);
		if (condition === 'queue-deadline') dto.targets.items[0].queueDeadlineAt = confirmed;
		expect(() => parseRangeRequestDetail(dto)).toThrow(RangeContractError);
	});
	it('does not demand a full partition from a single interval page and keeps out-of-range pages empty', () => {
		const dto = detail();
		dto.intervals = {
			...dto.intervals,
			size: 2,
			totalPages: 2,
			items: dto.intervals.items.slice(0, 2)
		};
		expect(parseRangeRequestDetail(dto).intervals.items).toHaveLength(2);
		dto.intervals = { ...dto.intervals, page: 2, items: [] };
		expect(parseRangeRequestDetail(dto).intervals.totalElements).toBe(4);
	});
	it('rejects duplicate list request IDs and inaccurate page totals', () => {
		const duplicate = {
			items: [request(), request()],
			page: 0,
			size: 20,
			totalElements: 2,
			totalPages: 1
		};
		expect(() => parseRangeRequestPage(duplicate)).toThrow(RangeContractError);
		expect(() =>
			parseRangeRequestPage({ ...duplicate, items: [request()], totalElements: 1, totalPages: 2 })
		).toThrow(RangeContractError);
	});
});

describe('range endpoints through the shared cookie and CSRF transport', () => {
	it.each(['explicit', 'legacy'])(
		'rejects a %s LIST_ONLY receipt for a confirmed detail request without retransmission',
		async (variant) => {
			const input = {
				...body(),
				mode: 'FORCE' as const,
				forceConfirmed: true,
				collectionProfile: 'LIST_WITH_DETAILS' as const
			};
			const dto: Record<string, unknown> = { ...request(), mode: 'FORCE', forceConfirmed: true };
			if (variant === 'legacy') {
				delete dto.collectionProfile;
				delete dto.expectedOperations;
			}
			const fetcher = respond(dto, 202);
			await expect(createRangeCollection(fetcher, input)).rejects.toBeInstanceOf(
				RangeContractError
			);
			expect(fetcher).toHaveBeenCalledTimes(1);
		}
	);
	it('accepts an exactly matching details receipt but rejects an unexpected detail upgrade', async () => {
		const input = {
			...body(),
			mode: 'FORCE' as const,
			forceConfirmed: true,
			collectionProfile: 'LIST_WITH_DETAILS' as const
		};
		const dto = {
			...request(),
			mode: 'FORCE',
			forceConfirmed: true,
			collectionProfile: 'LIST_WITH_DETAILS',
			expectedOperations: [
				'BID_NOTICE_LIST',
				'LICENSE_LIMIT',
				'PARTICIPATION_REGION',
				'BASE_AMOUNT',
				'BID_RESULT'
			]
		};
		expect((await createRangeCollection(respond(dto, 202), input)).collectionProfile).toEqual({
			kind: 'known',
			value: 'LIST_WITH_DETAILS'
		});
		await expect(
			createRangeCollection(respond(dto, 202), { ...input, collectionProfile: 'LIST_ONLY' })
		).rejects.toBeInstanceOf(RangeContractError);
	});
	it('posts only preview fields once with existing credentials and CSRF', async () => {
		setCsrfToken('test-csrf');
		const fetcher = respond(preview());
		await previewRangeCollection(fetcher, body());
		expect(fetcher).toHaveBeenCalledTimes(1);
		const [url, options] = fetcher.mock.calls[0];
		expect(url).toBe('/api/v1/admin/nara/range-collection-previews');
		expect(options).toMatchObject({
			method: 'POST',
			credentials: 'same-origin',
			headers: { 'X-CSRF-Token': 'test-csrf' }
		});
		expect(JSON.parse(String(options?.body))).toEqual({
			selection,
			mode: 'MISSING_ONLY',
			pageSize: 1000
		});
	});
	it('accepts a real 202 receipt without rejecting the old preview used for same-key recovery', async () => {
		const fetcher = respond(request(), 202);
		expect((await createRangeCollection(fetcher, body())).requestId).toBe(requestId);
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/nara/range-collection-requests');
		expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({
			requestKey: key,
			reason: '확인 필요',
			preview: body().preview
		});
	});
	it('requires nonempty 202 data and never retransmits automatically', async () => {
		const fetcher = respond(null, 202);
		await expect(createRangeCollection(fetcher, body())).rejects.toBeInstanceOf(ApiError);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it('requires the response key and normalized body to match the submitted request', async () => {
		const dto = request();
		dto.reason = 'different';
		await expect(createRangeCollection(respond(dto, 202), body())).rejects.toBeInstanceOf(
			RangeContractError
		);
		const plan = preview();
		plan.pageSize = 999;
		await expect(previewRangeCollection(respond(plan), body())).rejects.toBeInstanceOf(
			RangeContractError
		);
	});
	it('uses exact independent page queries and safe decimal path IDs', async () => {
		const fetcher = respond(detail());
		await getRangeRequestDetail(fetcher, requestId);
		expect(fetcher.mock.calls[0][0]).toBe(
			`/api/v1/admin/nara/range-collection-requests/${requestId}?targetPage=0&targetSize=20&intervalPage=0&intervalSize=20`
		);
		const list = respond({
			items: [request()],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1
		});
		await getRangeRequests(list);
		expect(list.mock.calls[0][0]).toBe(
			'/api/v1/admin/nara/range-collection-requests?page=0&size=20'
		);
	});
	it('restores only by-key GET and propagates an uncommitted 404 without POST or a new key', async () => {
		const fetcher = respond(request());
		await getRangeRequestByKey(fetcher, key);
		expect(fetcher.mock.calls[0][0]).toBe(
			`/api/v1/admin/nara/range-collection-requests/by-key/${key}`
		);
		expect(fetcher.mock.calls[0][1]?.method).toBe('GET');
		const missing = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				new Response(JSON.stringify({ isSuccess: false, code: 'NRC009' }), { status: 404 })
			);
		await expect(getRangeRequestByKey(missing, key)).rejects.toMatchObject({
			status: 404,
			code: 'NRC009'
		});
		expect(missing).toHaveBeenCalledTimes(1);
	});
	it('validates IDs, input and page boundaries before any HTTP call', async () => {
		const fetcher = respond(request());
		await expect(getRangeRequestDetail(fetcher, '../1')).rejects.toBeInstanceOf(RangeInputError);
		await expect(getRangeRequestByKey(fetcher, 'bad-key')).rejects.toBeInstanceOf(RangeInputError);
		await expect(getRangeRequests(fetcher, { page: 0, size: 101 })).rejects.toBeInstanceOf(
			RangeInputError
		);
		await expect(
			previewRangeCollection(fetcher, { ...body(), pageSize: 0 })
		).rejects.toBeInstanceOf(RangeInputError);
		expect(fetcher).not.toHaveBeenCalled();
	});
	it('does not display another request or a silently reset page as the requested result', async () => {
		const dto = detail();
		dto.request.requestId = '42';
		await expect(getRangeRequestDetail(respond(dto), requestId)).rejects.toBeInstanceOf(
			RangeContractError
		);
		await expect(
			getRangeRequests(
				respond({ items: [request()], page: 0, size: 20, totalElements: 1, totalPages: 1 }),
				{ page: 1, size: 20 }
			)
		).rejects.toBeInstanceOf(RangeContractError);
	});
});
