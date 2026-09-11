import { describe, expect, it } from 'vitest';
import { RangeInputError } from './range-collection-error';
import {
	rangeDurationLabel,
	rangeErrorMessage,
	rangeKstInputToUtc,
	rangeReceiptBadge,
	rangeTargetBadge,
	rangeUtcToKstInput,
	rangeWindowInputIssue,
	rangeWindowLabel,
	rangeCollectionPlanLabel,
	rangeExpectedOperationsLabel
} from './range-collection-presentation';
import { rangeOperationBadge } from './range-collection-presentation';
import type { RangeOperationObservation } from './range-collection';
import type { RangeRequest, RangeTarget } from './range-collection';

describe('range request presentation', () => {
	it.each([
		'COMPLETED',
		'PARTIALLY_FAILED',
		'FAILED',
		'SKIPPED',
		'ABORTED',
		'PENDING',
		'RUNNING'
	] as const)('does not label %s as detail publication', (value) => {
		const item = {
			operation: { kind: 'known', value: 'BASE_AMOUNT' },
			status: { kind: 'known', value }
		} as RangeOperationObservation;
		expect(rangeOperationBadge(item).label).not.toMatch(/공개|확보|수집 성공/);
		expect(rangeOperationBadge({ ...item, status: { kind: 'unknown', raw: 'NEW' } }).tone).toBe(
			'neutral'
		);
	});
	it('labels detail selection as a plan while preserving unknown operation names', () => {
		const plan = {
			collectionProfile: { kind: 'known', value: 'LIST_WITH_DETAILS' } as const,
			expectedOperations: [
				{ kind: 'known', value: 'BASE_AMOUNT' } as const,
				{ kind: 'unknown', raw: 'FUTURE' } as const
			]
		};
		expect(rangeCollectionPlanLabel(plan)).toBe('목록과 상세 포함');
		expect(rangeExpectedOperationsLabel(plan)).toBe('기초금액·A값 / 미지원 (FUTURE)');
		expect(
			rangeCollectionPlanLabel({ ...plan, collectionProfile: { kind: 'unknown', raw: 'FUTURE' } })
		).toBe('미지원 수집 범위 (FUTURE)');
	});
	it('preserves UTC minute entry in KST including supported year boundaries', () => {
		expect(rangeUtcToKstInput('2026-09-09T15:00:00.000000000Z')).toBe('2026-09-10T00:00');
		expect(rangeUtcToKstInput('1999-12-31T15:00:00Z')).toBe('2000-01-01T00:00');
		expect(() => rangeUtcToKstInput('9998-12-31T15:00:00Z')).toThrow();
		expect(() => rangeUtcToKstInput('2026-09-09T15:00:01Z')).toThrow();
	});
	it('blocks overlong and future originals without clipping and accepts past 31 days', () => {
		const now = new Date('2026-09-10T01:00:00Z').getTime();
		expect(rangeWindowInputIssue('2026-06-10T00:00', '2026-09-10T00:00', now)).toContain('31일');
		expect(rangeWindowInputIssue('2026-09-10T00:00', '2026-09-11T00:00', now)).toContain('미래');
		expect(rangeWindowInputIssue('2026-08-10T00:00', '2026-09-10T00:00', now)).toBeNull();
		expect(rangeWindowInputIssue('2026-09-10T00:00', '2026-09-10T00:00', now)).not.toBeNull();
	});
	it('converts fixed KST minute inputs without using browser local timezone', () => {
		expect(rangeKstInputToUtc('2026-09-10T00:00')).toBe('2026-09-09T15:00:00Z');
		expect(rangeKstInputToUtc('2024-02-29T23:59')).toBe('2024-02-29T14:59:00Z');
	});
	it.each([
		'2025-02-29T00:00',
		'2026-09-10T24:00',
		'2026-09-10T00:60',
		'2026-09-10T00:00:00',
		'',
		'bad'
	])('rejects invalid datetime %s', (value) => {
		expect(() => rangeKstInputToUtc(value)).toThrow(RangeInputError);
	});
	it('labels half-open boundaries and grouped duration without synthetic runs', () => {
		expect(rangeWindowLabel('2026-09-09T15:00:00Z', '2026-09-09T15:30:00Z')).toContain('미만 KST');
		expect(rangeDurationLabel(3661)).toBe('1시간 1분 1초');
	});
	it('does not color accepted, NO_ACTION or unknown as source execution success', () => {
		const request = {
			operation: { kind: 'known', value: 'BID_NOTICE_LIST' },
			mode: { kind: 'known', value: 'MISSING_ONLY' },
			status: { kind: 'known', value: 'ACCEPTED' }
		} as RangeRequest;
		expect(rangeReceiptBadge(request)).toEqual({ label: '접수됨', tone: 'info' });
		request.terminal = true;
		request.activeTargetCount = 0;
		expect(rangeReceiptBadge(request)).toEqual({ label: '처리 종료', tone: 'info' });
		request.status = { kind: 'known', value: 'NO_ACTION' };
		expect(rangeReceiptBadge(request)).toEqual({ label: '실행 불필요', tone: 'info' });
		request.operation = { kind: 'unknown', raw: 'FUTURE' };
		expect(rangeReceiptBadge(request).tone).toBe('neutral');
	});
	it('separates queued, prepared and running facts without a success tone', () => {
		const target = {
			status: { kind: 'known', value: 'QUEUED' },
			attemptId: null,
			runId: null
		} as RangeTarget;
		expect(rangeTargetBadge(target)).toEqual({ label: '실행 대기 (QUEUED)', tone: 'info' });
		target.attemptId = '9223372036854775807';
		expect(rangeTargetBadge(target)).toEqual({
			label: '실행 준비됨 · 실행 대기 (QUEUED)',
			tone: 'info'
		});
		target.status = { kind: 'known', value: 'RUNNING' };
		target.runId = '42';
		expect(rangeTargetBadge(target)).toEqual({ label: '실행 중 (RUNNING)', tone: 'info' });
		target.status = { kind: 'known', value: 'RETRY_WAIT' };
		expect(rangeTargetBadge(target)).toEqual({ label: '재시도 대기 (RETRY_WAIT)', tone: 'info' });
		target.status = { kind: 'known', value: 'SUCCEEDED' };
		expect(rangeTargetBadge(target)).toEqual({ label: '수집 성공 (SUCCEEDED)', tone: 'success' });
		target.status = { kind: 'known', value: 'NEEDS_REVIEW' };
		target.attemptId = null;
		target.runId = null;
		expect(rangeTargetBadge(target)).toEqual({
			label: '검토 필요 · 자동 처리 종료 (NEEDS_REVIEW)',
			tone: 'warning'
		});
		target.status = { kind: 'unknown', raw: 'FUTURE_STATUS' };
		expect(rangeTargetBadge(target)).toEqual({
			label: '미지원 상태 (FUTURE_STATUS)',
			tone: 'neutral'
		});
	});
	it('explains recovery 404 uncertainty and local preflight failure separately', () => {
		expect(rangeErrorMessage({ kind: 'not-found', status: 404, acceptance: 'unknown' })).toContain(
			'미커밋'
		);
		expect(rangeErrorMessage({ kind: 'network', status: null, acceptance: 'not-sent' })).toContain(
			'전송하지 않았습니다'
		);
	});
	it.each(['preview-expired', 'stale-plan'] as const)(
		'keeps retry %s guidance consistent with a locked uncertain request',
		(kind) => {
			expect(rangeErrorMessage({ kind, status: 409, acceptance: 'unknown' })).toContain(
				'원래 요청 확인'
			);
			expect(rangeErrorMessage({ kind, status: 409, acceptance: 'rejected' })).toContain(
				'새 미리보기'
			);
		}
	);
});
