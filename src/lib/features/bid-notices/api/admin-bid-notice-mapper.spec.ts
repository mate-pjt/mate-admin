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

function frozenContractItem(
	id: number,
	row: AdminBidNoticePageDto['items'][number]['row']
): AdminBidNoticePageDto['items'][number] {
	const providedAmount = row.baseAmountAvailability === 'PROVIDED' ? row.baseAmount : null;
	const multipleClassifications = row.knownClassificationCount > 1;
	return {
		notice: {
			id,
			bidNtceNo: `R26BK${id}`,
			bidNtceOrd: '00',
			noticeName: '동결 계약 공고',
			bidType: 'GOODS',
			status: 'NORMAL',
			progressState: 'OPEN',
			noticePublishedAt: '2026-08-13T09:00:00+09:00',
			bidQualificationRegistrationDeadlineAt: null,
			contractMethod: 'GENERAL',
			noticeAgencyName: '조달청',
			demandAgencyName: '수요기관',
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
			representativeIndustry: null,
			industryCount: 0,
			resultSummary: null
		},
		row,
		management: {
			scope: 'CLASSIFICATION',
			knownClassificationCount: row.knownClassificationCount,
			providedValueCount: multipleClassifications
				? row.knownClassificationCount
				: providedAmount == null
					? 0
					: 1,
			minBaseAmount: multipleClassifications ? 8800000 : providedAmount,
			maxBaseAmount: multipleClassifications ? 9000000 : providedAmount,
			singleBaseAmount: multipleClassifications ? null : providedAmount,
			lastCompleteSnapshotAt: '2026-08-13T09:00:00+09:00',
			classificationCatalogAvailability:
				row.knownClassificationCount === 0 ? 'SOURCE_NOT_PROVIDED' : 'PROVIDED',
			licenseLimitStatus: 'NO_ROWS',
			displayState: {
				licenseLimit: notRequestedCollectionState,
				participationRegion: notRequestedCollectionState,
				baseAmount: notRequestedCollectionState,
				aValue: notRequestedCollectionState,
				purchaseItem: notRequestedCollectionState,
				purchaseItemStatus: 'UNKNOWN',
				bidResult: notRequestedCollectionState,
				bidResultCompleteness: 'NOT_EVALUATED',
				projectAmountAvailability: 'INCOMPLETE_INPUT',
				pureConstructionCostAvailability: 'NOT_APPLICABLE'
			},
			dataQualityStatus: 'HEALTHY',
			qualityIssueCount: 0,
			qualityIssueCodes: [],
			latestCollectionRunId: null,
			lastCollectedAt: '2026-08-13T09:01:00+09:00',
			lastEnrichedAt: null,
			updatedAt: '2026-08-13T09:01:00+09:00',
			revision: `${id}:1`,
			userPublished: id % 2 === 0,
			exclusionStatus: 'INCLUDED',
			availableActions: []
		}
	};
}

describe('admin bid notice mapper', () => {
	it('maps the frozen 0, 1, and 2+ row payload without regrouping or renumbering', () => {
		const rows = [
			frozenContractItem(20, {
				kind: 'NOTICE',
				bidClsfcNo: null,
				knownClassificationCount: 0,
				observedAt: null,
				baseAmount: null,
				baseAmountAvailability: 'NOT_APPLICABLE'
			}),
			frozenContractItem(21, {
				kind: 'CLASSIFICATION',
				bidClsfcNo: '7',
				knownClassificationCount: 1,
				observedAt: '2026-08-13T09:00:00+09:00',
				baseAmount: 8700000,
				baseAmountAvailability: 'PROVIDED'
			}),
			...['1', '2', '10'].map((bidClsfcNo, index) =>
				frozenContractItem(22, {
					kind: 'CLASSIFICATION',
					bidClsfcNo,
					knownClassificationCount: 3,
					observedAt: '2026-08-13T09:00:00+09:00',
					baseAmount: 8800000 + index * 100000,
					baseAmountAvailability: 'PROVIDED'
				})
			)
		];
		const mapped = mapAdminBidNoticePage({
			items: rows,
			page: 0,
			size: 20,
			totalElements: 5,
			totalPages: 1,
			hasNext: false
		});

		expect(mapped.items.map((item) => item.row.key)).toEqual([
			'20:NOTICE',
			'21:7',
			'22:1',
			'22:2',
			'22:10'
		]);
		expect(mapped.items.map((item) => item.row.bidClsfcNo)).toEqual([null, '7', '1', '2', '10']);
		expect(mapped.items.map((item) => item.management.userPublished)).toEqual([
			true,
			false,
			true,
			true,
			true
		]);
		expect(mapped).toMatchObject({ totalElements: 5, totalPages: 1, hasNext: false });
	});

	it('rejects a list item when the server omits its user publication value', () => {
		const item = frozenContractItem(20, {
			kind: 'NOTICE',
			bidClsfcNo: null,
			knownClassificationCount: 0,
			observedAt: null,
			baseAmount: null,
			baseAmountAvailability: 'NOT_APPLICABLE'
		});
		item.management.userPublished = undefined;

		expect(() =>
			mapAdminBidNoticePage({
				items: [item],
				page: 0,
				size: 20,
				totalElements: 1,
				totalPages: 1,
				hasNext: false
			})
		).toThrow('공고 사용자 공개 여부 응답이 올바르지 않습니다.');
	});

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
					row: {
						kind: 'CLASSIFICATION',
						bidClsfcNo: '1',
						knownClassificationCount: 1,
						observedAt: '2026-08-13T09:00:00+09:00',
						baseAmount: 8800000,
						baseAmountAvailability: 'PROVIDED'
					},
					management: {
						scope: 'CLASSIFICATION',
						knownClassificationCount: 1,
						providedValueCount: 1,
						minBaseAmount: 8800000,
						maxBaseAmount: 8800000,
						singleBaseAmount: 8800000,
						lastCompleteSnapshotAt: '2026-08-13T09:00:00+09:00',
						classificationCatalogAvailability: 'PROVIDED',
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
						userPublished: true,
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
		expect(mapped.row).toEqual({
			kind: 'CLASSIFICATION',
			bidClsfcNo: '1',
			knownClassificationCount: 1,
			observedAt: '2026-08-13T09:00:00+09:00',
			baseAmount: 8800000,
			baseAmountAvailability: 'PROVIDED',
			key: '17:1',
			contractIssue: null
		});
		expect(mapped.representativeIndustry).toEqual({
			code: '1426',
			name: '정보통신공사업',
			mappedToMaster: true
		});
		expect(mapped.industryCount).toBe(2);
		expect(mapped.management).toMatchObject({ latestCollectionRunId: '21' });
		expect(mapped.management.userPublished).toBe(true);
		expect(mapped.management.displayState.purchaseItemStatus).toBe('HAS_ROWS');
		expect(mapped.management.displayState.projectAmountAvailability).toBe('INCOMPLETE_INPUT');
		expect(mapped).not.toHaveProperty('admin');
	});

	it.each([
		['empty', ''],
		['double zero', '00'],
		['leading zero', '01'],
		['negative', '-1'],
		['leading zeros', '0001'],
		['non-ASCII digit', '１'],
		['non-digit character', '1A'],
		['51 characters', '1'.repeat(51)]
	])('preserves a noncanonical %s classification identity while surfacing it', (_, identity) => {
		const item = frozenContractItem(25, {
			kind: 'CLASSIFICATION',
			bidClsfcNo: identity,
			knownClassificationCount: 1,
			observedAt: '2026-08-13T09:00:00+09:00',
			baseAmount: 8700000,
			baseAmountAvailability: 'PROVIDED'
		});

		const mapped = mapAdminBidNoticePage({
			items: [item],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false
		}).items[0].row;

		expect(mapped).toMatchObject({
			bidClsfcNo: identity,
			key: `25:${identity}`,
			contractIssue: 'INVALID_IDENTITY'
		});
	});

	it.each(['0', '1'.repeat(50)])(
		'accepts canonical classification identity %s unchanged',
		(identity) => {
			const item = frozenContractItem(26, {
				kind: 'CLASSIFICATION',
				bidClsfcNo: identity,
				knownClassificationCount: 1,
				observedAt: '2026-08-13T09:00:00+09:00',
				baseAmount: 8700000,
				baseAmountAvailability: 'PROVIDED'
			});

			const mapped = mapAdminBidNoticePage({
				items: [item],
				page: 0,
				size: 20,
				totalElements: 1,
				totalPages: 1,
				hasNext: false
			}).items[0].row;

			expect(mapped).toMatchObject({
				bidClsfcNo: identity,
				key: `26:${identity}`,
				contractIssue: null
			});
		}
	);

	it('surfaces contradictory row contracts without discarding the list item', () => {
		const dto: AdminBidNoticePageDto = {
			items: [
				{
					notice: {
						id: 18,
						bidNtceNo: 'R26BK0018',
						bidNtceOrd: '00',
						noticeName: '계약 오류 공고',
						bidType: 'GOODS',
						status: 'NORMAL',
						progressState: 'OPEN',
						noticePublishedAt: null,
						bidQualificationRegistrationDeadlineAt: null,
						contractMethod: null,
						noticeAgencyName: null,
						demandAgencyName: null,
						bidBeginAt: null,
						bidCloseAt: null,
						openAt: null,
						budgetAmount: null,
						estimatedPrice: null,
						basePrice: null,
						baseAmountPublicationStatus: 'UNCHECKED',
						aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
						lowerBoundRate: null,
						lowerBoundRateStatus: 'NOT_PROVIDED',
						participationRegionStatus: 'UNKNOWN',
						participationRegionDisplayName: null,
						participationRegions: [],
						representativeIndustry: null,
						industryCount: 0,
						resultSummary: null
					},
					row: {
						kind: 'CLASSIFICATION',
						bidClsfcNo: null,
						knownClassificationCount: 1,
						observedAt: null,
						baseAmount: null,
						baseAmountAvailability: 'PROVIDED'
					},
					management: {
						scope: 'CLASSIFICATION',
						knownClassificationCount: 1,
						providedValueCount: 0,
						minBaseAmount: null,
						maxBaseAmount: null,
						singleBaseAmount: null,
						lastCompleteSnapshotAt: null,
						classificationCatalogAvailability: 'NOT_EVALUATED',
						licenseLimitStatus: 'UNKNOWN',
						displayState: {
							licenseLimit: notRequestedCollectionState,
							participationRegion: notRequestedCollectionState,
							baseAmount: notRequestedCollectionState,
							aValue: notRequestedCollectionState,
							purchaseItem: notRequestedCollectionState,
							purchaseItemStatus: 'UNKNOWN',
							bidResult: notRequestedCollectionState,
							bidResultCompleteness: 'NOT_EVALUATED',
							projectAmountAvailability: 'NOT_EVALUATED',
							pureConstructionCostAvailability: 'NOT_APPLICABLE'
						},
						dataQualityStatus: 'INCOMPLETE',
						qualityIssueCount: 0,
						qualityIssueCodes: [],
						latestCollectionRunId: null,
						lastCollectedAt: null,
						lastEnrichedAt: null,
						updatedAt: '2026-08-13T09:00:00+09:00',
						revision: '18:1',
						userPublished: false,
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

		expect(mapAdminBidNoticePage(dto).items[0].row.contractIssue).toBe('INVALID_IDENTITY');
	});

	it('rejects a NOTICE row that claims known classifications', () => {
		const item = frozenContractItem(23, {
			kind: 'NOTICE',
			bidClsfcNo: null,
			knownClassificationCount: 2,
			observedAt: null,
			baseAmount: null,
			baseAmountAvailability: 'NOT_EVALUATED'
		});

		const mapped = mapAdminBidNoticePage({
			items: [item],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
			hasNext: false
		});

		expect(mapped.items[0].row.contractIssue).toBe('INVALID_CLASSIFICATION_COUNT');
	});

	it('assigns a unique rendering key while surfacing a duplicate composite identity', () => {
		const duplicate = frozenContractItem(24, {
			kind: 'CLASSIFICATION',
			bidClsfcNo: '7',
			knownClassificationCount: 1,
			observedAt: '2026-08-13T09:00:00+09:00',
			baseAmount: 8700000,
			baseAmountAvailability: 'PROVIDED'
		});

		const mapped = mapAdminBidNoticePage({
			items: [duplicate, duplicate],
			page: 0,
			size: 20,
			totalElements: 2,
			totalPages: 1,
			hasNext: false
		});

		expect(mapped.items.map((item) => item.row.key)).toEqual(['24:7', '24:7:DUPLICATE:2']);
		expect(mapped.items.map((item) => item.row.contractIssue)).toEqual([null, 'DUPLICATE_KEY']);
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
			userPublished: false,
			exclusionStatus: 'INCLUDED',
			availableActions: []
		};

		expect(mapManagement(dto)).toMatchObject({
			bidNoticeId: '17',
			userPublished: false,
			latestCollectionRunId: null,
			lastCollectedAt: null,
			lastEnrichedAt: null
		});
	});

	it.each([undefined, null, 'true', 1])(
		'rejects an invalid user publication value: %s',
		(userPublished) => {
			const dto: ManagementDto = {
				bidNoticeId: 17,
				userPublished,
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

			expect(() => mapManagement(dto)).toThrow('공고 사용자 공개 여부 응답이 올바르지 않습니다.');
		}
	);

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
