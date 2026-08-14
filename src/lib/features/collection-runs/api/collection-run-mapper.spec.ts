import { describe, expect, it } from 'vitest';
import {
	toCollectionRunDetail,
	toCollectionRunPage,
	toProcessingJobPage,
	type CollectionRunDetailDto,
	type CollectionRunListDto,
	type ProcessingJobListDto
} from './collection-run-mapper';

const jobSummary = {
	totalJobCount: 4,
	activeJobCount: 1,
	processedJobCount: 2,
	partiallyProcessedJobCount: 1,
	failedJobCount: 0,
	itemCount: 120,
	succeededItemCount: 116,
	failedItemCount: 2,
	excludedItemCount: 2
};

const run = {
	collectionRunId: 9_007_199_254_740_992,
	collectionRunKey: 'nara-20260729-1000',
	collectionMode: 'INCREMENTAL' as const,
	windowStart: '2026-07-29T01:00:00Z',
	windowEnd: '2026-07-29T01:10:00Z',
	status: 'RUNNING' as const,
	startedAt: '2026-07-29T01:11:00Z',
	completedAt: null,
	operations: [{ operation: 'BID_NOTICE_LIST' as const, status: 'RUNNING' as const }],
	jobSummary
};

describe('collection run mapper', () => {
	it('normalizes identifiers as strings and keeps server aggregates', () => {
		const dto: CollectionRunListDto = {
			items: [run],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false,
			summary: {
				totalRunCount: 48,
				runningRunCount: 1,
				activeJobCount: 3,
				attentionRequiredRunCount: 2
			}
		};

		const result = toCollectionRunPage(dto);

		expect(result.items[0]?.id).toBe(String(run.collectionRunId));
		expect(result.items[0]?.jobSummary).toEqual(jobSummary);
		expect(result.summary.totalRunCount).toBe(48);
	});

	it('fills missing optional operation aggregates without failing the detail screen', () => {
		const dto: CollectionRunDetailDto = {
			...run,
			errorMessage: null
		};

		const result = toCollectionRunDetail(dto);

		expect(result.operations[0]).toMatchObject({
			totalCount: 0,
			fetchedCount: 0,
			sourcePayloadCount: 0,
			startedAt: null,
			completedAt: null
		});
		expect(result.operations[0]?.jobSummary.totalJobCount).toBe(0);
	});

	it('maps processing job counters and identifiers', () => {
		const dto: ProcessingJobListDto = {
			items: [
				{
					processingJobId: '123',
					payloadType: 'BASE_AMOUNT',
					queryType: null,
					pageNo: 2,
					status: 'PARTIALLY_PROCESSED',
					processingAttemptCount: 2,
					nextRetryAt: null,
					itemCount: 10,
					succeededItemCount: 8,
					failedItemCount: 1,
					excludedItemCount: 1,
					processedAt: '2026-07-29T01:14:00Z',
					updatedAt: '2026-07-29T01:14:00Z',
					errorMessage: '한 item의 A값 형식이 올바르지 않습니다.'
				}
			],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false
		};

		const result = toProcessingJobPage(dto);

		expect(result.items[0]).toMatchObject({
			id: '123',
			status: 'PARTIALLY_PROCESSED',
			succeededItemCount: 8,
			failedItemCount: 1,
			excludedItemCount: 1
		});
	});
});
