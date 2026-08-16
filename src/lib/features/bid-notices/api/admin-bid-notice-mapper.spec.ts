import { describe, expect, it } from 'vitest';
import {
	mapAuditEventPage,
	mapAdminBidNoticePage,
	mapManagement,
	mapSourceTracePage,
	type AdminBidNoticePageDto,
	type AuditEventPageDto,
	type ManagementDto,
	type SourceTracePageDto
} from './admin-bid-notice-mapper';

const notRequestedCollectionState = {
	status: 'NOT_REQUESTED',
	reasonCode: 'NO_COLLECTION_REQUEST',
	freshness: 'NO_SUCCESS',
	lastAttemptedAt: null,
	lastSuccessfulAt: null,
	sourceVersionAt: null
} as const;

describe('admin bid notice mapper', () => {
	it('keeps notice facts and management facts in separate boundaries', () => {
		const dto: AdminBidNoticePageDto = {
			items: [
				{
					notice: {
						id: 17,
						bidNtceNo: 'R26BK0017',
						bidNtceOrd: '00',
						noticeName: '업무용 노트북 구매',
						bidType: 'GOODS',
						status: 'NORMAL',
						progressState: 'OPEN',
						noticePublishedAt: '2026-08-13T09:00:00+09:00',
						bidQualificationRegistrationDeadlineAt: null,
						contractMethod: 'GENERAL',
						noticeAgencyName: '서울시',
						demandAgencyName: '서울시',
						bidBeginAt: null,
						bidCloseAt: '2026-08-20T10:00:00+09:00',
						openAt: null,
						budgetAmount: 10000000,
						estimatedPrice: 9000000,
						basePrice: null,
						baseAmountPublicationStatus: 'UNCHECKED',
						aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
						lowerBoundRate: null,
						lowerBoundRateStatus: 'NOT_PROVIDED',
						participationRegionStatus: 'NO_ROWS',
						participationRegionDisplayName: '지역 제한 없음',
						participationRegions: [],
						representativeIndustry: {
							code: '1426',
							name: '정보통신공사업',
							mappedToMaster: true
						},
						industryCount: 2,
						resultSummary: null
					},
					management: {
						licenseLimitStatus: 'HAS_ROWS',
						displayState: {
							licenseLimit: notRequestedCollectionState,
							participationRegion: notRequestedCollectionState,
							baseAmount: notRequestedCollectionState,
							aValue: notRequestedCollectionState,
							purchaseItem: notRequestedCollectionState,
							purchaseItemStatus: 'HAS_ROWS',
							bidResult: notRequestedCollectionState,
							bidResultCompleteness: 'NOT_EVALUATED',
							projectAmountAvailability: 'INCOMPLETE_INPUT',
							pureConstructionCostAvailability: 'NOT_APPLICABLE'
						},
						dataQualityStatus: 'HEALTHY',
						qualityIssueCount: 0,
						qualityIssueCodes: [],
						latestCollectionRunId: 21,
						lastCollectedAt: '2026-08-13T09:01:00+09:00',
						lastEnrichedAt: null,
						updatedAt: '2026-08-13T09:01:00+09:00',
						revision: '17:1',
						exclusionStatus: 'INCLUDED',
						availableActions: []
					}
				}
			],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false
		};

		const mapped = mapAdminBidNoticePage(dto).items[0];

		expect(mapped.notice).toMatchObject({ id: '17', noticeName: '업무용 노트북 구매' });
		expect(mapped.representativeIndustry).toEqual({
			code: '1426',
			name: '정보통신공사업',
			mappedToMaster: true
		});
		expect(mapped.industryCount).toBe(2);
		expect(mapped.management).toMatchObject({ latestCollectionRunId: '21' });
		expect(mapped.management.displayState.purchaseItemStatus).toBe('HAS_ROWS');
		expect(mapped.management.displayState.projectAmountAvailability).toBe('INCOMPLETE_INPUT');
		expect(mapped).not.toHaveProperty('admin');
	});

	it('preserves nullable management facts while normalizing identifiers', () => {
		const dto: ManagementDto = {
			bidNoticeId: 17,
			licenseLimitStatus: 'FETCH_FAILED',
			dataQualityStatus: 'INCOMPLETE',
			qualityIssueCount: 1,
			qualityIssueCodes: ['LICENSE_LIMIT_PENDING'],
			latestCollectionRunId: null,
			lastCollectedAt: null,
			lastEnrichedAt: null,
			updatedAt: '2026-08-13T10:00:00+09:00',
			revision: '17:1',
			exclusionStatus: 'INCLUDED',
			availableActions: []
		};

		expect(mapManagement(dto)).toMatchObject({
			bidNoticeId: '17',
			latestCollectionRunId: null,
			lastCollectedAt: null,
			lastEnrichedAt: null
		});
	});

	it('builds stable source trace keys without exposing an original payload body', () => {
		const dto: SourceTracePageDto = {
			items: [
				{
					operation: 'BID_NOTICE_LIST',
					sourceEndpoint: 'getBidPblancListInfoCnstwkPPSSrch',
					requestKey: 'safe-key',
					sourcePayloadId: 31,
					processingJobId: 41,
					collectionRunId: 51,
					jobStatus: 'PROCESSED',
					processingAttemptCount: 1,
					itemCount: 1,
					succeededItemCount: 1,
					failedItemCount: 0,
					excludedItemCount: 0,
					errorCode: null,
					safeErrorSummary: null,
					fetchedAt: '2026-08-13T10:00:00+09:00',
					updatedAt: '2026-08-13T10:00:01+09:00'
				}
			],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false
		};

		const mapped = mapSourceTracePage(dto);

		expect(mapped.items[0]).toMatchObject({
			key: '41:31',
			sourcePayloadId: '31',
			processingJobId: '41',
			collectionRunId: '51'
		});
		expect(mapped.items[0]).not.toHaveProperty('payloadJson');
		expect(mapped.items[0]).not.toHaveProperty('requestParams');
	});

	it('normalizes every audit identifier without changing the event result', () => {
		const dto: AuditEventPageDto = {
			items: [
				{
					id: 1,
					action: 'RECOLLECT_BASE_AMOUNT',
					manualExecutionId: '18bd1ba2-3c6a-4a65-a4ce-c665f3179f56',
					targetType: 'BID_NOTICE',
					targetId: 17,
					actorPrincipal: 'internal-api',
					actorOperatorId: null,
					result: 'FAILED',
					safeSummary: '기초금액 수동 재수집이 실패했습니다.',
					errorCode: 'BASE_AMOUNT_BACKFILL_FAILED',
					occurredAt: '2026-08-13T10:00:00+09:00'
				}
			],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false
		};

		expect(mapAuditEventPage(dto).items[0]).toMatchObject({
			id: '1',
			targetId: '17',
			actorOperatorId: null,
			result: 'FAILED'
		});
	});
});
