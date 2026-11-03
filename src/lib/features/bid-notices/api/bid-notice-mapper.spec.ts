import { describe, expect, it } from 'vitest';
import { mapBidNoticeDetail, type BidNoticeDetailDto } from './bid-notice-mapper';

const completedCollectionState = {
	status: 'SUCCEEDED',
	reasonCode: 'COLLECTION_COMPLETED',
	freshness: 'CURRENT',
	lastAttemptedAt: '2026-08-16T10:00:00+09:00',
	lastSuccessfulAt: '2026-08-16T10:00:00+09:00',
	sourceVersionAt: '2026-08-16T09:00:00+09:00'
} as const;

describe('bid notice detail mapper', () => {
	it('preserves backend metadata semantics without recalculating project amounts', () => {
		const dto: BidNoticeDetailDto = {
			id: 88,
			sourceKey: { bidNtceNo: 'R26BK0088', bidNtceOrd: '00' },
			header: {
				noticeName: '전문 용역',
				referenceNumber: null,
				bidType: 'SERVICE',
				status: 'NORMAL',
				noticeChangedAt: null,
				changeReason: null,
				noticeUrl: null
			},
			amount: {
				budgetAmount: 999,
				estimatedPrice: 100,
				vatAmount: 10,
				projectAmount: 777,
				projectAmountAvailability: 'PROVIDED',
				priceDecisionMethod: null,
				basePrice: null,
				baseAmountPublicationStatus: 'UNCHECKED',
				baseAmountCollectionState: completedCollectionState,
				aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
				aValueCollectionState: completedCollectionState,
				lowerBoundRate: null,
				lowerBoundRateStatus: 'NOT_PROVIDED',
				pureConstructionCost: null,
				pureConstructionCostAvailability: 'NOT_APPLICABLE'
			},
			procedure: {
				bidMethod: null,
				contractMethod: null,
				successfulBidMethod: null,
				successfulBidMethodStandard: null,
				internationalBid: { value: false, availability: 'PROVIDED' },
				rebidAllowed: { value: null, availability: 'NOT_PROVIDED' },
				bidSecurityCreditorName: null
			},
			agencies: {
				noticeAgency: {
					name: null,
					officerName: null,
					officerPhone: null,
					officerEmail: null
				},
				demandAgency: { name: null, officerEmail: null },
				orderingRegionName: null
			},
			eligibility: {
				isLocalRestricted: false,
				isIndustryRestricted: true,
				isSiteExplanationRequired: false,
				isPqRequired: false,
				isDetailedBid: false,
				performanceCompetition: { value: true, availability: 'PROVIDED' },
				manufacturingRestriction: { value: false, availability: 'PROVIDED' },
				mutualMarketEntry: { value: null, availability: 'NOT_APPLICABLE' },
				industries: [{ code: '721', name: '전문용역', mappedToMaster: true }],
				licenseLimitStatus: 'HAS_ROWS',
				participationRegionStatus: 'NO_ROWS',
				participationRegionDisplayName: null,
				participationRegions: []
			},
			jointSupply: {
				methodCode: null,
				methodName: null,
				agreementReceiptMethod: '방문 제출',
				agreementReceiptType: 'OTHER',
				agreementDeadlineAt: null,
				agreementDeadlineAvailability: 'NOT_PROVIDED',
				regionalMandatoryStatus: 'REFER_TO_NOTICE'
			},
			classificationContext: {
				scope: 'CLASSIFICATION',
				selectedBidClsfcNo: null,
				knownClassificationCount: 1,
				classifications: [{ bidClsfcNo: '1' }]
			},
			schedule: {
				noticePublishedAt: null,
				bidQualificationRegistrationDeadlineAt: null,
				bidBeginAt: null,
				bidCloseAt: null,
				openAt: null
			},
			originalNotice: { available: true, noticeUrl: 'https://www.g2b.go.kr/notices/R26BK0088' }
		};

		const mapped = mapBidNoticeDetail(dto);

		expect(mapped.id).toBe('88');
		expect(mapped.header.noticeUrl).toBe('https://www.g2b.go.kr/notices/R26BK0088');
		expect(mapped.amount.projectAmount).toBe(777);
		expect(mapped.amount.projectAmount).not.toBe(
			(mapped.amount.estimatedPrice ?? 0) + (mapped.amount.vatAmount ?? 0)
		);
		expect(mapped.procedure.internationalBid).toEqual({
			value: false,
			availability: 'PROVIDED'
		});
		expect(mapped.eligibility.mutualMarketEntry).toEqual({
			value: null,
			availability: 'NOT_APPLICABLE'
		});
		expect(mapped.jointSupply).toEqual(dto.jointSupply);
		expect(mapped.eligibility.industries).toEqual([{ name: '전문용역' }]);

		expect(() =>
			mapBidNoticeDetail({
				...dto,
				classificationContext: {
					...dto.classificationContext,
					selectedBidClsfcNo: '2'
				}
			})
		).toThrow('공고 분류 identity 응답이 MAT-132 계약과 일치하지 않습니다.');
		expect(() =>
			mapBidNoticeDetail({
				...dto,
				classificationContext: {
					...dto.classificationContext,
					knownClassificationCount: 2,
					classifications: [{ bidClsfcNo: '1' }, { bidClsfcNo: '1' }]
				}
			})
		).toThrow('공고 분류 identity 응답이 MAT-132 계약과 일치하지 않습니다.');
		expect(
			mapBidNoticeDetail({
				...dto,
				classificationContext: {
					scope: 'CLASSIFICATION',
					selectedBidClsfcNo: null,
					knownClassificationCount: 0,
					classifications: []
				}
			}).classificationContext
		).toEqual({
			scope: 'CLASSIFICATION',
			selectedBidClsfcNo: null,
			knownClassificationCount: 0,
			classifications: []
		});
		expect(
			mapBidNoticeDetail({
				...dto,
				classificationContext: {
					scope: 'CLASSIFICATION',
					selectedBidClsfcNo: null,
					knownClassificationCount: 3,
					classifications: [{ bidClsfcNo: '10' }, { bidClsfcNo: '2' }, { bidClsfcNo: '1' }]
				}
			}).classificationContext.classifications
		).toEqual([{ bidClsfcNo: '1' }, { bidClsfcNo: '2' }, { bidClsfcNo: '10' }]);

		expect(
			mapBidNoticeDetail({
				...dto,
				classificationContext: {
					scope: 'CLASSIFICATION',
					selectedBidClsfcNo: '0',
					knownClassificationCount: 2,
					classifications: [{ bidClsfcNo: '1' }, { bidClsfcNo: '0' }]
				}
			}).classificationContext
		).toMatchObject({
			selectedBidClsfcNo: '0',
			classifications: [{ bidClsfcNo: '0' }, { bidClsfcNo: '1' }]
		});

		for (const identity of ['', '00', '01', '-1', '0001', '１', '1A', '1'.repeat(51)]) {
			expect(() =>
				mapBidNoticeDetail({
					...dto,
					classificationContext: {
						scope: 'CLASSIFICATION',
						selectedBidClsfcNo: null,
						knownClassificationCount: 1,
						classifications: [{ bidClsfcNo: identity }]
					}
				})
			).toThrow('공고 분류 identity 응답이 MAT-132 계약과 일치하지 않습니다.');
		}

		expect(
			mapBidNoticeDetail({
				...dto,
				header: { ...dto.header, bidType: 'CONSTRUCTION' },
				classificationContext: {
					scope: 'NOTICE',
					selectedBidClsfcNo: null,
					knownClassificationCount: 0,
					classifications: []
				}
			}).classificationContext
		).toEqual({
			scope: 'NOTICE',
			selectedBidClsfcNo: null,
			knownClassificationCount: 0,
			classifications: []
		});
	});
});
