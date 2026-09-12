import { describe, expect, it, vi } from 'vitest';
import { getCoverageDay, getCoverageRange } from './collection-coverage-api';
import { parseCoverageDay, parseCoverageRange } from './collection-coverage-parser';
import { toCoverageDay, toCoverageRange } from './collection-coverage-mapper';
import { CoverageContractError, CoverageQueryError } from '../domain/collection-coverage-error';
import { expectedCoverageGroups } from '../domain/collection-coverage-query';
import type { CoverageDayDto, CoverageRangeDto } from './collection-coverage-dto';

const query = {
	startDate: '2026-09-10',
	endDate: '2026-09-10',
	businessType: 'CONSTRUCTION' as const
};
const details = { status: 'UNKNOWN', counts: null };
function dayFixture(): CoverageDayDto {
	const start = Date.parse('2026-09-09T15:00:00Z');
	return {
		timeZone: 'Asia/Seoul',
		asOf: '2026-09-11T01:00:00.123456789Z',
		selection: {
			startDate: query.startDate,
			endDate: query.endDate,
			expectedGroups: expectedCoverageGroups(query.businessType)
		},
		operationalConfigured: true,
		autoRecoveryConfigured: false,
		graceSeconds: 1800,
		date: query.startDate,
		evidence: [],
		slots: Array.from({ length: 48 }, (_, index) => ({
			windowStart: new Date(start + index * 1_800_000).toISOString(),
			windowEndExclusive: new Date(start + (index + 1) * 1_800_000).toISOString(),
			listCoverage: {
				operation: 'BID_NOTICE_LIST',
				coverageStatus: 'MISSING',
				scopeStatus: 'FULL',
				hasGracePeriod: false,
				hasFuturePeriod: false,
				activeAttemptCount: 0,
				groups: expectedCoverageGroups(query.businessType).map((key) => ({
					...key,
					coverageStatus: 'MISSING',
					managedIntervals: [
						{
							start: new Date(start + index * 1_800_000).toISOString(),
							endExclusive: new Date(start + (index + 1) * 1_800_000).toISOString()
						}
					],
					eligibleIntervals: [
						{
							start: new Date(start + index * 1_800_000).toISOString(),
							endExclusive: new Date(start + (index + 1) * 1_800_000).toISOString()
						}
					],
					missingIntervals: [
						{
							start: new Date(start + index * 1_800_000).toISOString(),
							endExclusive: new Date(start + (index + 1) * 1_800_000).toISOString()
						}
					],
					coveredIntervals: [],
					graceIntervals: [],
					futureIntervals: [],
					latestAttempt: null,
					lastSuccess: null,
					activeAttemptCount: 0,
					unverifiedAttempt: null
				}))
			},
			detailAcquisition: { ...details }
		}))
	};
}
function rangeFixture(): CoverageRangeDto {
	const { timeZone, asOf, selection, operationalConfigured, autoRecoveryConfigured, graceSeconds } =
		dayFixture();
	return {
		timeZone,
		asOf,
		selection,
		operationalConfigured,
		autoRecoveryConfigured,
		graceSeconds,
		days: [
			{
				date: query.startDate,
				listCoverage: {
					operation: 'BID_NOTICE_LIST',
					coverageStatus: 'MISSING',
					managedDurationSeconds: 172800,
					eligibleDurationSeconds: 172800,
					coveredDurationSeconds: 0,
					missingDurationSeconds: 172800,
					activeAttemptCount: 0
				},
				detailAcquisition: { ...details }
			}
		]
	};
}
function certifiedFixture(): CoverageDayDto {
	const day = dayFixture();
	const slot = day.slots[0];
	const group = slot.listCoverage.groups[0];
	day.evidence = [
		{
			...expectedCoverageGroups(query.businessType)[0],
			evidenceId: 'evidence-1',
			runId: 42,
			windowStart: slot.windowStart,
			windowEndExclusive: slot.windowEndExclusive,
			verifiedAt: '2026-09-09T15:31:00.123456789Z',
			pageCount: 1,
			totalCount: 0
		}
	];
	group.coverageStatus = 'VERIFIED';
	group.coveredIntervals = [
		{ start: slot.windowStart, endExclusive: slot.windowEndExclusive, evidenceIds: ['evidence-1'] }
	];
	group.missingIntervals = [];
	group.lastSuccess = { evidenceId: 'evidence-1', verifiedAt: day.evidence[0].verifiedAt };
	group.latestAttempt = {
		runId: 99,
		status: 'FAILED',
		startedAt: '2026-09-09T15:40:00Z',
		windowStart: slot.windowStart,
		windowEndExclusive: slot.windowEndExclusive
	};
	slot.listCoverage.coverageStatus = 'PARTIAL';
	return day;
}
function response(data: unknown, status = 200): typeof fetch {
	return vi.fn(async () => new Response(JSON.stringify({ isSuccess: true, data }), { status }));
}

describe('coverage runtime contract and mapping', () => {
	it('preserves source zero rows, precise timestamps, partial certification and a newer failed attempt', () => {
		const result = toCoverageDay(parseCoverageDay(certifiedFixture(), query));
		expect(result.asOf).toBe('2026-09-11T01:00:00.123456789Z');
		expect(result.evidence[0]).toMatchObject({ runId: '42', totalCount: 0, pageCount: 1 });
		expect(result.slots[0].listCoverage.coverageStatus).toEqual({
			kind: 'known',
			value: 'PARTIAL'
		});
		expect(result.slots[0].listCoverage.groups[0]).toMatchObject({
			coverageStatus: { kind: 'known', value: 'VERIFIED' },
			latestAttempt: { runId: '99', status: { kind: 'known', value: 'FAILED' } },
			lastSuccess: { evidenceId: 'evidence-1' }
		});
		expect(result.slots[0].detailAcquisition).toEqual({
			status: { kind: 'known', value: 'UNKNOWN' },
			counts: null
		});
	});
	it('does not recompute server status and distinguishes unfamiliar enums', () => {
		const day = certifiedFixture();
		day.slots[0].listCoverage.coverageStatus = 'SERVER_NEW_STATUS';
		day.slots[0].listCoverage.scopeStatus = 'NEW_SCOPE';
		day.slots[0].detailAcquisition.status = 'NEW_DETAIL';
		const result = toCoverageDay(parseCoverageDay(day, query));
		expect(result.slots[0].listCoverage.coverageStatus).toEqual({
			kind: 'unknown',
			raw: 'SERVER_NEW_STATUS'
		});
		expect(result.slots[0].listCoverage.scopeStatus).toEqual({ kind: 'unknown', raw: 'NEW_SCOPE' });
		expect(result.slots[0].detailAcquisition.status).toEqual({
			kind: 'unknown',
			raw: 'NEW_DETAIL'
		});
	});
	it('keeps unknown operation separate even when the server coverage state is VERIFIED', () => {
		const range = rangeFixture();
		range.days[0].listCoverage.operation = 'NEW_OPERATION';
		range.days[0].listCoverage.coverageStatus = 'VERIFIED';
		const result = toCoverageRange(parseCoverageRange(range, query));
		expect(result.days[0].listCoverage.operation).toEqual({
			kind: 'unknown',
			raw: 'NEW_OPERATION'
		});
		expect(result.days[0].listCoverage.coverageStatus).toEqual({
			kind: 'known',
			value: 'VERIFIED'
		});
	});
	it('retains group certification from the same run even when that run failed overall', () => {
		const day = certifiedFixture();
		day.slots[0].listCoverage.groups[0].latestAttempt!.runId = 42;
		const result = toCoverageDay(parseCoverageDay(day, query));
		expect(result.evidence[0].runId).toBe('42');
		expect(result.slots[0].listCoverage.groups[0]).toMatchObject({
			coverageStatus: { kind: 'known', value: 'VERIFIED' },
			latestAttempt: { runId: '42', status: { kind: 'known', value: 'FAILED' } }
		});
	});
	it('preserves independent inactive configuration and group-duration totals', () => {
		const range = rangeFixture();
		range.operationalConfigured = false;
		range.graceSeconds = null;
		const result = toCoverageRange(parseCoverageRange(range, query));
		expect(result).toMatchObject({
			operationalConfigured: false,
			autoRecoveryConfigured: false,
			graceSeconds: null
		});
		expect(result.days[0].listCoverage.managedDurationSeconds).toBe(172800);
	});
	it.each([
		[
			'missing slot',
			(day: CoverageDayDto) => {
				day.slots.pop();
			}
		],
		[
			'duplicate slot',
			(day: CoverageDayDto) => {
				day.slots[1] = day.slots[0];
			}
		],
		[
			'wrong end',
			(day: CoverageDayDto) => {
				day.slots[0].windowEndExclusive = '2026-09-09T15:29:59Z';
			}
		],
		[
			'missing group',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups.pop();
			}
		],
		[
			'duplicate group',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[1] = day.slots[0].listCoverage.groups[0];
			}
		],
		[
			'missing selection group',
			(day: CoverageDayDto) => {
				day.selection.expectedGroups.pop();
			}
		],
		[
			'duplicate selection group',
			(day: CoverageDayDto) => {
				day.selection.expectedGroups[1] = day.selection.expectedGroups[0];
			}
		],
		[
			'missing evidence',
			(day: CoverageDayDto) => {
				day.evidence = [];
			}
		],
		[
			'duplicate evidence',
			(day: CoverageDayDto) => {
				day.evidence.push(day.evidence[0]);
			}
		],
		[
			'wrong evidence group',
			(day: CoverageDayDto) => {
				day.evidence[0].queryType = 'CHANGED_AT';
			}
		],
		[
			'evidence does not cover interval',
			(day: CoverageDayDto) => {
				day.evidence[0].windowStart = '2026-09-09T15:00:00.000000001Z';
			}
		],
		[
			'empty proof',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[0].coveredIntervals[0].evidenceIds = [];
			}
		],
		[
			'duplicate proof',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[0].coveredIntervals[0].evidenceIds.push('evidence-1');
			}
		],
		[
			'unknown last success',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[0].lastSuccess!.evidenceId = 'not-found';
			}
		],
		[
			'last success time drift',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[0].lastSuccess!.verifiedAt =
					'2026-09-09T15:31:00.123456788Z';
			}
		],
		[
			'unsafe ID',
			(day: CoverageDayDto) => {
				day.evidence[0].runId = Number.MAX_SAFE_INTEGER + 1;
			}
		],
		[
			'unsafe attempt ID',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[0].latestAttempt!.runId = Number.MAX_SAFE_INTEGER + 1;
			}
		],
		[
			'negative count',
			(day: CoverageDayDto) => {
				day.evidence[0].totalCount = -1;
			}
		],
		[
			'fractional count',
			(day: CoverageDayDto) => {
				day.evidence[0].totalCount = 1.5;
			}
		],
		[
			'unsafe count',
			(day: CoverageDayDto) => {
				day.evidence[0].totalCount = Number.MAX_SAFE_INTEGER + 1;
			}
		],
		[
			'zero proof pages',
			(day: CoverageDayDto) => {
				day.evidence[0].pageCount = 0;
			}
		],
		[
			'non-UTC instant',
			(day: CoverageDayDto) => {
				day.asOf = '2026-09-11T10:00:00+09:00';
			}
		],
		[
			'too precise instant',
			(day: CoverageDayDto) => {
				day.asOf = '2026-09-11T01:00:00.1234567891Z';
			}
		],
		[
			'invalid instant date',
			(day: CoverageDayDto) => {
				day.asOf = '2026-02-30T01:00:00Z';
			}
		],
		[
			'wrong date',
			(day: CoverageDayDto) => {
				day.date = '2026-09-11';
			}
		],
		[
			'outside-slot interval',
			(day: CoverageDayDto) => {
				day.slots[0].listCoverage.groups[0].managedIntervals[0].start = '2026-09-09T14:59:59Z';
			}
		]
	])('rejects %s without filling healthy data', (_name, mutate) => {
		const day = certifiedFixture();
		mutate(day);
		expect(() => parseCoverageDay(day, query)).toThrow(CoverageContractError);
	});
	it.each([
		null,
		[],
		{},
		{ ...rangeFixture(), days: [] },
		{ ...rangeFixture(), days: [rangeFixture().days[0], rangeFixture().days[0]] }
	])('rejects malformed or incomplete range %j', (value) => {
		expect(() => parseCoverageRange(value, query)).toThrow(CoverageContractError);
	});
	it('rejects missing nullable fields rather than treating missing as null', () => {
		const day: unknown = { ...dayFixture(), graceSeconds: undefined };
		expect(() => parseCoverageDay(day, query)).toThrow(CoverageContractError);
	});
	it('strips unexpected source payload fields', () => {
		const result = parseCoverageDay(
			{ ...dayFixture(), sourcePayload: 'must-not-propagate' },
			query
		);
		expect(result).not.toHaveProperty('sourcePayload');
	});
});

describe('coverage same-origin GET boundary', () => {
	it('uses the exact range endpoint and filter without UI query parameters', async () => {
		const fetcher = response(rangeFixture());
		await expect(getCoverageRange(fetcher, query)).resolves.toHaveProperty('days');
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/nara/collection-coverage?startDate=2026-09-10&endDate=2026-09-10&businessType=CONSTRUCTION',
			{
				method: 'GET',
				credentials: 'same-origin',
				headers: { Accept: 'application/json' },
				body: undefined
			}
		);
	});
	it('uses the exact day endpoint and optional business filter', async () => {
		const fetcher = response(dayFixture());
		await expect(
			getCoverageDay(fetcher, { date: query.startDate, businessType: query.businessType })
		).resolves.toHaveProperty('slots');
		expect(fetcher).toHaveBeenCalledExactlyOnceWith(
			'/api/v1/admin/nara/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION',
			expect.objectContaining({ method: 'GET', credentials: 'same-origin' })
		);
	});
	it('omits businessType for all six groups', async () => {
		const range = rangeFixture();
		range.selection.expectedGroups = expectedCoverageGroups();
		const fetcher = response(range);
		await expect(
			getCoverageRange(fetcher, { startDate: query.startDate, endDate: query.endDate })
		).resolves.toHaveProperty('selection.expectedGroups', expectedCoverageGroups());
		expect(vi.mocked(fetcher).mock.calls[0][0]).toBe(
			'/api/v1/admin/nara/collection-coverage?startDate=2026-09-10&endDate=2026-09-10'
		);
	});
	it.each([401, 403, 404, 409, 429, 500, 503])(
		'propagates HTTP %i once without fallback',
		async (status) => {
			const fetcher = vi.fn(
				async () =>
					new Response(JSON.stringify({ isSuccess: false, code: 'CODE', traceId: 'trace' }), {
						status
					})
			);
			await expect(getCoverageRange(fetcher, query)).rejects.toMatchObject({
				status,
				code: 'CODE',
				traceId: 'trace'
			});
			expect(fetcher).toHaveBeenCalledTimes(1);
		}
	);
	it('preserves a network failure without retry', async () => {
		const failure = new TypeError('offline');
		const fetcher = vi.fn().mockRejectedValue(failure);
		await expect(getCoverageRange(fetcher, query)).rejects.toBe(failure);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it('rejects invalid input before touching the network', async () => {
		const fetcher = vi.fn();
		await expect(getCoverageDay(fetcher, { date: '2026-02-30' })).rejects.toBeInstanceOf(
			CoverageQueryError
		);
		expect(fetcher).not.toHaveBeenCalled();
	});
	it('rejects HTTP success with a broken data contract', async () => {
		await expect(getCoverageRange(response({}), query)).rejects.toBeInstanceOf(
			CoverageContractError
		);
	});
});
