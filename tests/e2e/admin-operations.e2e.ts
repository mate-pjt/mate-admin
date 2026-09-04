import { expect, test } from '@playwright/test';

const completedCollectionState = {
	status: 'SUCCEEDED',
	reasonCode: 'COLLECTION_COMPLETED',
	freshness: 'CURRENT',
	lastAttemptedAt: '2026-08-13T04:27:08+09:00',
	lastSuccessfulAt: '2026-08-13T04:27:08+09:00',
	sourceVersionAt: '2026-08-13T04:00:00+09:00'
};

const notRequestedCollectionState = {
	status: 'NOT_REQUESTED',
	reasonCode: 'NO_COLLECTION_REQUEST',
	freshness: 'NO_SUCCESS',
	lastAttemptedAt: null,
	lastSuccessfulAt: null,
	sourceVersionAt: null
};

const pendingCollectionState = {
	status: 'PENDING',
	reasonCode: 'WAITING_FOR_SOURCE',
	freshness: 'NO_SUCCESS',
	lastAttemptedAt: '2026-08-15T09:00:00+09:00',
	lastSuccessfulAt: null,
	sourceVersionAt: null
};

const processingCollectionState = {
	status: 'PROCESSING',
	reasonCode: 'SOURCE_PROCESSING',
	freshness: 'NO_SUCCESS',
	lastAttemptedAt: '2026-08-15T09:01:00+09:00',
	lastSuccessfulAt: null,
	sourceVersionAt: null
};

const partiallyFailedStaleCollectionState = {
	status: 'PARTIALLY_FAILED',
	reasonCode: 'ITEM_PROCESSING_PARTIALLY_FAILED',
	freshness: 'STALE',
	lastAttemptedAt: '2026-08-15T09:02:00+09:00',
	lastSuccessfulAt: '2026-08-14T09:02:00+09:00',
	sourceVersionAt: '2026-08-14T09:00:00+09:00'
};

const failedCollectionState = {
	status: 'FAILED',
	reasonCode: 'EXTERNAL_COLLECTION_FAILED',
	freshness: 'NO_SUCCESS',
	lastAttemptedAt: '2026-08-15T09:03:00+09:00',
	lastSuccessfulAt: null,
	sourceVersionAt: null
};

const failedStaleCollectionState = {
	...partiallyFailedStaleCollectionState,
	status: 'FAILED',
	reasonCode: 'SOURCE_PROCESSING_FAILED'
};

test.beforeEach(async ({ page }) => {
	page.on('request', (request) => {
		expect(request.url()).not.toContain('/internal/');
	});
});

test('keeps page one visible when the administrator bid notice API fails', async ({ page }) => {
	await page.route('**/api/v1/admin/bid-notices**', async (route) => {
		await route.fulfill({
			status: 404,
			json: {
				isSuccess: false,
				data: null,
				code: 'C003',
				message: '요청한 데이터를 찾을 수 없습니다.'
			}
		});
	});

	await page.goto('/bid-notices');

	await expect(page.getByText('전체 0건 · 페이지당 20개')).toBeVisible();
	await expect(page.getByLabel('1페이지')).toHaveAttribute('aria-current', 'page');
	await expect(page.getByText('이전', { exact: true })).toBeVisible();
	await expect(page.getByText('다음', { exact: true })).toBeVisible();
	const resultRegion = page.getByRole('region', { name: '공고 조회 결과' });
	await expect(resultRegion.getByText(/수집 실패/)).toHaveCount(0);
});

test('queries administrator bid notices and opens independent detail sections', async ({
	page
}) => {
	await page.route('**/api/v1/**', async (route) => {
		const url = new URL(route.request().url());
		if (url.pathname.endsWith('/admin/bid-notices/7/management-summary')) {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 7,
						licenseLimitStatus: 'HAS_ROWS',
						dataQualityStatus: 'HEALTHY',
						qualityIssueCount: 0,
						qualityIssueCodes: [],
						latestCollectionRunId: 10,
						lastCollectedAt: '2026-08-13T04:27:08+09:00',
						lastEnrichedAt: '2026-08-13T04:27:25+09:00',
						updatedAt: '2026-08-13T04:27:08+09:00',
						revision: '7:1786553228550',
						userPublished: true,
						exclusionStatus: 'INCLUDED',
						availableActions: ['RECOLLECT_BASE_AMOUNT', 'RECOLLECT_A_VALUE']
					}
				}
			});
			return;
		}
		if (url.pathname.endsWith('/bid-notices/7/base-amounts')) {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 7,
						businessType: 'CONSTRUCTION',
						scope: 'NOTICE',
						requestedBidClsfcNo: null,
						publicationStatus: 'PUBLISHED',
						classificationCatalogAvailability: 'NOT_APPLICABLE',
						lastCompleteSnapshotAt: '2026-08-16T10:00:00+09:00',
						sectionCollectionState: partiallyFailedStaleCollectionState,
						items: [
							{
								bidClsfcNo: null,
								observedAt: '2026-08-16T09:00:00+09:00',
								availability: 'PROVIDED',
								baseAmount: 98000000
							}
						]
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/admin/bid-notices/7') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						id: 7,
						sourceKey: { bidNtceNo: 'R26BK0007', bidNtceOrd: '00' },
						header: {
							noticeName: '시청사 환경개선공사',
							referenceNumber: '서울시-공사-2026-07',
							bidType: 'CONSTRUCTION',
							status: 'NORMAL',
							noticeChangedAt: null,
							changeReason: null,
							noticeUrl: 'https://www.g2b.go.kr/example'
						},
						amount: {
							budgetAmount: 120000000,
							estimatedPrice: 110000000,
							vatAmount: 11000000,
							projectAmount: 121000000,
							projectAmountAvailability: 'PROVIDED',
							priceDecisionMethod: '복수예비가격',
							basePrice: 98000000,
							baseAmountPublicationStatus: 'PUBLISHED',
							baseAmountCollectionState: partiallyFailedStaleCollectionState,
							aValueAcquisitionStatus: 'PUBLISHED',
							aValueCollectionState: failedStaleCollectionState,
							lowerBoundRate: 87.745,
							lowerBoundRateStatus: 'PROVIDED',
							pureConstructionCost: 90000000,
							pureConstructionCostAvailability: 'PROVIDED'
						},
						procedure: {
							bidMethod: '전자입찰',
							contractMethod: 'LIMITED',
							successfulBidMethod: '적격심사',
							successfulBidMethodStandard: '지방자치단체 입찰시 낙찰자 결정기준',
							internationalBid: { value: false, availability: 'PROVIDED' },
							rebidAllowed: { value: true, availability: 'PROVIDED' },
							bidSecurityCreditorName: '서울특별시'
						},
						agencies: {
							noticeAgency: {
								name: '서울시',
								officerName: '홍길동',
								officerPhone: '02-1234-5678',
								officerEmail: null
							},
							demandAgency: { name: '서울시', officerEmail: null },
							orderingRegionName: '서울특별시'
						},
						eligibility: {
							isLocalRestricted: true,
							isIndustryRestricted: true,
							isSiteExplanationRequired: false,
							isPqRequired: false,
							isDetailedBid: false,
							performanceCompetition: { value: false, availability: 'PROVIDED' },
							manufacturingRestriction: { value: null, availability: 'NOT_APPLICABLE' },
							mutualMarketEntry: { value: true, availability: 'PROVIDED' },
							industries: [{ name: '실내건축공사업' }],
							licenseLimitStatus: 'HAS_ROWS',
							participationRegionStatus: 'HAS_ROWS',
							participationRegionDisplayName: '서울특별시',
							participationRegions: [
								{
									name: '서울특별시',
									rawRegionName: '서울',
									mappingStatus: 'NEEDS_REVIEW'
								}
							]
						},
						jointSupply: {
							methodCode: '1',
							methodName: '공동이행방식',
							agreementReceiptMethod: null,
							agreementReceiptType: 'ELECTRONIC',
							agreementDeadlineAt: '2026-07-30T18:00:00+09:00',
							agreementDeadlineAvailability: 'PROVIDED',
							regionalMandatoryStatus: 'APPLICABLE'
						},
						schedule: {
							noticePublishedAt: '2026-07-28T09:00:00+09:00',
							bidQualificationRegistrationDeadlineAt: null,
							bidBeginAt: '2026-07-29T10:00:00+09:00',
							bidCloseAt: '2026-07-31T10:00:00+09:00',
							openAt: '2026-07-31T11:00:00+09:00'
						},
						classificationContext: {
							scope: 'NOTICE',
							selectedBidClsfcNo: null,
							knownClassificationCount: 0,
							classifications: []
						},
						attachments: [],
						originalNotice: {
							available: false,
							noticeUrl: 'https://www.g2b.go.kr/example'
						}
					}
				}
			});
			return;
		}

		expect(url.pathname).toBe('/api/v1/admin/bid-notices');
		expect(url.searchParams.get('sort')).toBe('BID_CLOSE_ASC');
		expect(url.searchParams.get('bidType')).toBe('CONSTRUCTION');
		expect(url.searchParams.getAll('quickFilter')).toEqual(['ACTION_REQUIRED']);
		expect(url.searchParams.getAll('aValueStatus')).toEqual(['WAITING_BASE_AMOUNT']);
		await route.fulfill({
			json: {
				isSuccess: true,
				data: {
					items: [
						{
							notice: {
								id: 7,
								bidNtceNo: 'R26BK0007',
								bidNtceOrd: '00',
								noticeName: '시청사 환경개선공사',
								bidType: 'CONSTRUCTION',
								status: 'NORMAL',
								noticeAgencyName: '서울시',
								demandAgencyName: '서울시',
								bidBeginAt: null,
								bidCloseAt: '2026-07-31T10:00:00+09:00',
								openAt: null,
								budgetAmount: 120000000,
								estimatedPrice: 110000000,
								basePrice: null,
								baseAmountPublicationStatus: 'UNCHECKED',
								aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
								lowerBoundRate: 87.745,
								lowerBoundRateStatus: 'PROVIDED',
								participationRegionStatus: 'HAS_ROWS',
								participationRegionDisplayName: '서울특별시',
								participationRegions: [],
								representativeIndustry: {
									code: '0037',
									name: '실내건축공사업',
									mappedToMaster: true
								},
								industryCount: 1
							},
							row: {
								kind: 'NOTICE',
								bidClsfcNo: null,
								knownClassificationCount: 0,
								observedAt: null,
								baseAmount: null,
								baseAmountAvailability: 'NOT_EVALUATED'
							},
							management: {
								scope: 'NOTICE',
								knownClassificationCount: 0,
								providedValueCount: 0,
								minBaseAmount: null,
								maxBaseAmount: null,
								singleBaseAmount: null,
								lastCompleteSnapshotAt: null,
								classificationCatalogAvailability: 'NOT_APPLICABLE',
								licenseLimitStatus: 'HAS_ROWS',
								displayState: {
									licenseLimit: completedCollectionState,
									participationRegion: completedCollectionState,
									baseAmount: completedCollectionState,
									aValue: completedCollectionState,
									purchaseItem: notRequestedCollectionState,
									purchaseItemStatus: 'UNKNOWN',
									bidResult: notRequestedCollectionState,
									bidResultCompleteness: 'NOT_EVALUATED',
									projectAmountAvailability: 'PROVIDED',
									pureConstructionCostAvailability: 'PROVIDED'
								},
								dataQualityStatus: 'HEALTHY',
								qualityIssueCount: 0,
								qualityIssueCodes: [],
								latestCollectionRunId: 10,
								lastCollectedAt: '2026-08-13T04:27:08+09:00',
								lastEnrichedAt: '2026-08-13T04:27:25+09:00',
								updatedAt: '2026-08-13T04:27:08+09:00',
								revision: '7:1786553228550',
								userPublished: true,
								exclusionStatus: 'INCLUDED',
								availableActions: ['RECOLLECT_BASE_AMOUNT', 'RECOLLECT_A_VALUE']
							}
						}
					],
					page: 0,
					size: 20,
					totalElements: 143,
					totalPages: 8,
					hasNext: true
				}
			}
		});
	});

	await page.goto(
		'/bid-notices?keyword=환경개선&bidType=CONSTRUCTION&quickFilter=ACTION_REQUIRED&aValueStatus=WAITING_BASE_AMOUNT'
	);
	await expect(page.getByRole('heading', { name: '공고', exact: true })).toBeVisible();
	await expect(page.getByText(/API 적용/)).toHaveCount(0);
	await expect(page.getByText(/API 연결 전/)).toHaveCount(0);
	const noticeRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '시청사 환경개선공사' }) });
	await expect(noticeRow).toContainText('기초금액 판정 전');
	await expect(noticeRow).toContainText('A값 기초금액 대기');
	await expect(noticeRow).toContainText('공개됨');
	await expect(page.getByLabel('2페이지')).toHaveAttribute(
		'href',
		'/bid-notices?keyword=%ED%99%98%EA%B2%BD%EA%B0%9C%EC%84%A0&bidType=CONSTRUCTION&quickFilter=ACTION_REQUIRED&aValueStatus=WAITING_BASE_AMOUNT&page=1'
	);
	await expect(page.getByText('전체 143건 · 페이지당 20개')).toBeVisible();
	await expect(page.getByRole('link', { name: '시청사 환경개선공사' })).toHaveAttribute(
		'href',
		/returnTo=.*keyword/
	);
	await page.getByRole('link', { name: '시청사 환경개선공사' }).click();
	await expect(page.getByRole('heading', { name: '시청사 환경개선공사' })).toBeVisible();
	await expect(page.getByText('사용자 공개됨', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: '구매품목' })).toHaveCount(0);
	const amountSection = page.getByRole('region', { name: '입찰 금액' });
	await expect(amountSection.getByText('부가가치세', { exact: true }).locator('..')).toContainText(
		'11,000,000원'
	);
	await expect(amountSection.getByText('사업금액', { exact: true }).locator('..')).toContainText(
		'121,000,000원'
	);
	await expect(amountSection.getByText('기초금액', { exact: true }).locator('..')).toContainText(
		'98,000,000원'
	);
	await expect(amountSection.getByText('기초금액', { exact: true }).locator('..')).toContainText(
		'일부 수집 실패 · 이전 데이터'
	);
	await expect(amountSection.getByText('기초금액', { exact: true }).locator('..')).toContainText(
		'마지막 정상 수집 2026. 08. 14. 09:02'
	);
	await expect(amountSection.getByText('A값 상태', { exact: true }).locator('..')).toContainText(
		'A값 획득'
	);
	await expect(amountSection.getByText('A값 상태', { exact: true }).locator('..')).toContainText(
		'수집 실패 · 이전 데이터'
	);
	await expect(amountSection.getByText('A값 상태', { exact: true }).locator('..')).toContainText(
		'마지막 정상 수집 2026. 08. 14. 09:02'
	);
	const procedureSection = page.getByRole('region', { name: '입찰 절차' });
	await expect(procedureSection).toContainText('서울시-공사-2026-07');
	await expect(procedureSection).toContainText('국내입찰');
	await expect(procedureSection).toContainText('재입찰 허용');
	await expect(procedureSection).toContainText('지방자치단체 입찰시 낙찰자 결정기준');
	const eligibilitySection = page.getByRole('region', { name: '참여 자격' });
	await expect(eligibilitySection).toContainText('실적경쟁 아님');
	await expect(
		eligibilitySection.getByText('제조 자격', { exact: true }).locator('..')
	).toContainText('해당 없음');
	await expect(eligibilitySection).toContainText('상호시장 진출 허용');
	const jointSupplySection = page.getByRole('region', { name: '공동수급' });
	await expect(jointSupplySection).toContainText('공동이행방식');
	await expect(jointSupplySection).toContainText('전자 제출');
	await expect(jointSupplySection).toContainText('2026. 07. 30. 18:00');
	await expect(jointSupplySection).toContainText('지역의무공동도급 적용');
	await expect(page.getByText('실내건축공사업')).toBeVisible();
	await expect(page.getByText('매핑 검토 필요')).toBeVisible();
	await expect(page.getByRole('link', { name: '목록으로' })).toHaveAttribute('href', /keyword=/);
});

test('renders the administrator list from explicit collection and availability states', async ({
	page
}) => {
	let listRequestCount = 0;
	const listItem = ({
		id,
		name,
		bidType,
		status = 'NORMAL',
		licenseLimitStatus,
		participationRegionStatus,
		participationRegionDisplayName,
		basePrice = null,
		baseAmountPublicationStatus = 'UNCHECKED',
		aValueAcquisitionStatus = 'WAITING_BASE_AMOUNT',
		bidClsfcNo = null,
		knownClassificationCount = 0,
		baseAmountAvailability = basePrice == null ? 'NOT_EVALUATED' : 'PROVIDED',
		displayState
	}: {
		id: number;
		name: string;
		bidType: 'CONSTRUCTION' | 'GOODS' | 'SERVICE';
		status?: 'NORMAL' | 'MODIFIED' | 'CANCELLED' | 'REBID';
		licenseLimitStatus: 'UNKNOWN' | 'HAS_ROWS' | 'NO_ROWS' | 'FETCH_FAILED';
		participationRegionStatus: 'UNKNOWN' | 'HAS_ROWS' | 'NO_ROWS' | 'FETCH_FAILED';
		participationRegionDisplayName: string | null;
		basePrice?: number | null;
		baseAmountPublicationStatus?: 'UNCHECKED' | 'PUBLISHED' | 'RECHECK_EXHAUSTED';
		aValueAcquisitionStatus?:
			| 'WAITING_BASE_AMOUNT'
			| 'PUBLISHED'
			| 'NOT_APPLICABLE'
			| 'APPLICABILITY_UNKNOWN'
			| 'RECONCILIATION_REQUIRED'
			| 'RECHECK_EXHAUSTED';
		bidClsfcNo?: string | null;
		knownClassificationCount?: number;
		baseAmountAvailability?:
			| 'PROVIDED'
			| 'NOT_EVALUATED'
			| 'SOURCE_NOT_PROVIDED'
			| 'NOT_APPLICABLE'
			| 'INCOMPLETE_INPUT'
			| 'INVALID_SOURCE';
		displayState: Record<string, unknown>;
	}) => ({
		notice: {
			id,
			bidNtceNo: `R26BK${String(id).padStart(4, '0')}`,
			bidNtceOrd: '00',
			noticeName: name,
			bidType,
			status,
			noticeAgencyName: '조달청',
			demandAgencyName: '수요기관',
			bidBeginAt: null,
			bidCloseAt: '2026-08-20T10:00:00+09:00',
			openAt: null,
			budgetAmount: null,
			estimatedPrice: null,
			basePrice,
			baseAmountPublicationStatus,
			aValueAcquisitionStatus,
			lowerBoundRate: null,
			lowerBoundRateStatus: 'NOT_PROVIDED',
			participationRegionStatus,
			participationRegionDisplayName,
			participationRegions: [],
			representativeIndustry:
				licenseLimitStatus === 'HAS_ROWS'
					? { code: '0037', name: '실내건축공사업', mappedToMaster: true }
					: null,
			industryCount: licenseLimitStatus === 'HAS_ROWS' ? 1 : 0
		},
		row: {
			kind: bidClsfcNo == null ? 'NOTICE' : 'CLASSIFICATION',
			bidClsfcNo,
			knownClassificationCount,
			observedAt: bidClsfcNo == null ? null : '2026-08-15T09:00:00+09:00',
			baseAmount: basePrice,
			baseAmountAvailability
		},
		management: {
			scope: bidType === 'CONSTRUCTION' ? 'NOTICE' : 'CLASSIFICATION',
			knownClassificationCount,
			providedValueCount: baseAmountAvailability === 'PROVIDED' ? 1 : 0,
			minBaseAmount: baseAmountAvailability === 'PROVIDED' ? basePrice : null,
			maxBaseAmount: baseAmountAvailability === 'PROVIDED' ? basePrice : null,
			singleBaseAmount: baseAmountAvailability === 'PROVIDED' ? basePrice : null,
			lastCompleteSnapshotAt: null,
			classificationCatalogAvailability:
				bidType === 'CONSTRUCTION'
					? 'NOT_APPLICABLE'
					: knownClassificationCount === 0
						? 'SOURCE_NOT_PROVIDED'
						: 'PROVIDED',
			licenseLimitStatus,
			displayState,
			dataQualityStatus: 'HEALTHY',
			qualityIssueCount: 0,
			qualityIssueCodes: [],
			latestCollectionRunId: null,
			lastCollectedAt: null,
			lastEnrichedAt: null,
			updatedAt: '2026-08-15T09:00:00+09:00',
			revision: `${id}:1`,
			userPublished: id % 2 === 0,
			exclusionStatus: 'INCLUDED',
			availableActions: []
		}
	});

	await page.route('**/api/v1/admin/bid-notices**', async (route) => {
		const url = new URL(route.request().url());
		expect(url.pathname).toBe('/api/v1/admin/bid-notices');
		listRequestCount += 1;
		await route.fulfill({
			json: {
				isSuccess: true,
				data: {
					items: [
						listItem({
							id: 101,
							name: '상태 진행 공사',
							bidType: 'CONSTRUCTION',
							status: 'MODIFIED',
							licenseLimitStatus: 'HAS_ROWS',
							participationRegionStatus: 'UNKNOWN',
							participationRegionDisplayName: null,
							basePrice: 98000000,
							baseAmountPublicationStatus: 'PUBLISHED',
							aValueAcquisitionStatus: 'PUBLISHED',
							displayState: {
								licenseLimit: processingCollectionState,
								participationRegion: pendingCollectionState,
								baseAmount: partiallyFailedStaleCollectionState,
								aValue: failedStaleCollectionState,
								purchaseItem: notRequestedCollectionState,
								purchaseItemStatus: 'UNKNOWN',
								bidResult: failedCollectionState,
								bidResultCompleteness: 'NOT_EVALUATED',
								projectAmountAvailability: 'INCOMPLETE_INPUT',
								pureConstructionCostAvailability: 'INVALID_SOURCE'
							}
						}),
						listItem({
							id: 102,
							name: '품목 없는 물품',
							bidType: 'GOODS',
							bidClsfcNo: '7',
							knownClassificationCount: 1,
							baseAmountAvailability: 'SOURCE_NOT_PROVIDED',
							licenseLimitStatus: 'NO_ROWS',
							participationRegionStatus: 'NO_ROWS',
							participationRegionDisplayName: '지역 제한 없음',
							displayState: {
								licenseLimit: completedCollectionState,
								participationRegion: completedCollectionState,
								baseAmount: notRequestedCollectionState,
								aValue: notRequestedCollectionState,
								purchaseItem: completedCollectionState,
								purchaseItemStatus: 'NO_ROWS',
								bidResult: completedCollectionState,
								bidResultCompleteness: 'NOT_PUBLISHED',
								projectAmountAvailability: 'SOURCE_NOT_PROVIDED',
								pureConstructionCostAvailability: 'NOT_APPLICABLE'
							}
						}),
						listItem({
							id: 105,
							name: '취소된 용역',
							bidType: 'SERVICE',
							status: 'CANCELLED',
							licenseLimitStatus: 'UNKNOWN',
							participationRegionStatus: 'UNKNOWN',
							participationRegionDisplayName: null,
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
							}
						}),
						...['1', '2', '10'].map((bidClsfcNo, index) =>
							listItem({
								id: 103,
								name: '품목 있는 물품',
								bidType: 'GOODS',
								bidClsfcNo,
								knownClassificationCount: 3,
								basePrice: 8800000 + index * 100000,
								licenseLimitStatus: 'HAS_ROWS',
								participationRegionStatus: 'HAS_ROWS',
								participationRegionDisplayName: '서울특별시',
								displayState: {
									licenseLimit: completedCollectionState,
									participationRegion: completedCollectionState,
									baseAmount: completedCollectionState,
									aValue: notRequestedCollectionState,
									purchaseItem: completedCollectionState,
									purchaseItemStatus: 'HAS_ROWS',
									bidResult: completedCollectionState,
									bidResultCompleteness: 'RESULTS_AVAILABLE',
									projectAmountAvailability: 'PROVIDED',
									pureConstructionCostAvailability: 'NOT_APPLICABLE'
								}
							})
						),
						listItem({
							id: 104,
							name: '미수집 용역',
							bidType: 'SERVICE',
							licenseLimitStatus: 'UNKNOWN',
							participationRegionStatus: 'UNKNOWN',
							participationRegionDisplayName: null,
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
							}
						})
					],
					page: 0,
					size: 20,
					totalElements: 7,
					totalPages: 1,
					hasNext: false
				}
			}
		});
	});

	await page.goto('/bid-notices?keyword=품목&bidType=GOODS&page=1');

	const constructionRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '상태 진행 공사' }) });
	await expect(constructionRow).toContainText('수집 중');
	await expect(constructionRow).toContainText('공개 전');
	await expect(constructionRow).toContainText('수집 대기');
	await expect(constructionRow).toContainText('98,000,000원');
	await expect(constructionRow).toContainText('일부 수집 실패 · 이전 데이터');
	await expect(constructionRow).toContainText('A값 획득 · 수집 실패 · 이전 데이터');
	await expect(constructionRow).toContainText('결과 수집 실패');
	await expect(constructionRow).toContainText('예산금액/배정예산 원천 미제공');
	await expect(constructionRow).toContainText('순공사비 원천 데이터 오류');
	const modifiedStatusHelp = constructionRow.getByRole('button', { name: /변경/ });
	const modifiedTooltip = constructionRow.locator('[role="tooltip"]');
	const modifiedDescriptionId = await modifiedStatusHelp.getAttribute('aria-describedby');
	if (!modifiedDescriptionId)
		throw new Error('변경 상태 trigger의 aria-describedby가 비어 있습니다.');
	const modifiedTooltipId = await modifiedTooltip.getAttribute('id');
	if (!modifiedTooltipId) throw new Error('변경 상태 tooltip의 id가 비어 있습니다.');
	expect(modifiedDescriptionId).toBe(modifiedTooltipId);
	await modifiedStatusHelp.focus();
	await expect(modifiedTooltip).toBeVisible();
	await modifiedStatusHelp.press('Escape');
	await expect(modifiedTooltip).toBeHidden();
	await modifiedStatusHelp.blur();
	await expect(modifiedTooltip).toBeHidden();
	await modifiedStatusHelp.focus();
	await expect(modifiedTooltip).toBeVisible();
	await modifiedStatusHelp.blur();
	await expect(modifiedTooltip).toBeHidden();

	const cancelledRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '취소된 용역' }) });
	const cancelledStatusHelp = cancelledRow.getByRole('button', { name: /취소/ });
	const cancelledTooltip = cancelledRow.locator('[role="tooltip"]');
	const cancelledDescriptionId = await cancelledStatusHelp.getAttribute('aria-describedby');
	if (!cancelledDescriptionId)
		throw new Error('취소 상태 trigger의 aria-describedby가 비어 있습니다.');
	const cancelledTooltipId = await cancelledTooltip.getAttribute('id');
	if (!cancelledTooltipId) throw new Error('취소 상태 tooltip의 id가 비어 있습니다.');
	expect(cancelledDescriptionId).toBe(cancelledTooltipId);
	await cancelledStatusHelp.hover();
	await expect(cancelledTooltip).toBeVisible();
	await page.getByRole('heading', { name: '공고', exact: true }).hover();
	await expect(cancelledTooltip).toBeHidden();

	const emptyGoodsRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '품목 없는 물품' }) });
	await expect(emptyGoodsRow).toContainText('업종 제한 없음');
	await expect(emptyGoodsRow).toContainText('공개됨');
	await expect(emptyGoodsRow).toContainText('지역 제한 없음');
	await expect(emptyGoodsRow).toContainText('기초금액 확인 전');
	await expect(
		emptyGoodsRow.getByRole('link', { name: '품목 없는 물품', exact: true })
	).toHaveAttribute('href', /bidClsfcNo=7/);
	await expect(emptyGoodsRow).not.toContainText('[7분류]');
	await expect(emptyGoodsRow).toContainText('품목 없음');
	await expect(emptyGoodsRow).toContainText('결과 미공개');
	await expect(emptyGoodsRow).toContainText('예산금액/배정예산 원천 미제공');
	await expect(emptyGoodsRow).toContainText('순공사비 해당 없음');
	await expect(emptyGoodsRow).not.toContainText('기초 수집 요청 전');
	await expect(emptyGoodsRow).not.toContainText('A값 수집 요청 전');

	const populatedGoodsRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '품목 있는 물품 [1분류]' }) });
	await expect(populatedGoodsRow).toContainText('품목 있음');
	await expect(populatedGoodsRow).toContainText('결과 제공됨');
	await expect(populatedGoodsRow).toContainText('8,800,000원');
	const currentListUrl = `${new URL(page.url()).pathname}${new URL(page.url()).search}`;
	for (const identity of ['1', '2', '10']) {
		const detailLink = page.getByRole('link', { name: `품목 있는 물품 [${identity}분류]` });
		await expect(detailLink).toBeVisible();
		const href = await detailLink.getAttribute('href');
		if (href === null) throw new Error(`상세 링크 href 누락: ${identity}`);
		const detailUrl = new URL(href, page.url());
		expect(detailUrl.searchParams.get('bidClsfcNo')).toBe(identity);
		expect(detailUrl.searchParams.get('returnTo')).toBe(currentListUrl);
	}

	const serviceRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '미수집 용역' }) });
	await expect(
		serviceRow.getByRole('link', { name: '미수집 용역', exact: true })
	).not.toHaveAttribute('href', /bidClsfcNo=/);
	await expect(serviceRow).toContainText('수집 요청 전');
	await expect(serviceRow).toContainText('기초금액 확인 전');
	await expect(serviceRow).toContainText('결과 수집 요청 전');
	await expect(serviceRow).not.toContainText('기초 수집 요청 전');
	await expect(serviceRow).not.toContainText('A값 수집 요청 전');
	await expect(serviceRow).toContainText('품목 수집 요청 전');
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(page.getByRole('link', { name: '품목 있는 물품 [10분류]' })).toBeVisible();
	await expect(page.getByText('금액', { exact: true }).first()).toBeVisible();
	expect(
		await page
			.locator('.table-region')
			.evaluate((element) => element.scrollWidth <= element.clientWidth)
	).toBe(true);
	expect(listRequestCount).toBe(1);
});

test('confirms a purchase item recollection before submitting the command', async ({ page }) => {
	let commandCount = 0;
	let purchaseFailure = false;
	let baseFailure = false;
	let resultFailure = false;
	let participantFailure = false;
	let purchaseRequestCount = 0;
	let baseRequestCount = 0;
	let resultRequestCount = 0;
	let participantRequestCount = 0;
	const participantResultIds: string[] = [];
	let delayPurchaseRetry = false;
	const purchaseRetryGate: { release: (() => void) | null } = { release: null };
	const purchaseQueries: Array<string | null> = [];
	await page.route('**/api/v1/**', async (route) => {
		const url = new URL(route.request().url());
		if (url.pathname === '/api/v1/admin/nara/purchase-item-collection-requests') {
			commandCount += 1;
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						requestId: 91,
						manualExecutionId: '019ffd00-0000-7000-8000-000000000091',
						status: 'PENDING',
						collectionRunId: 92,
						collectionTargetId: 93,
						duplicate: false
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/admin/bid-notices/45/management-summary') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 45,
						licenseLimitStatus: 'NO_ROWS',
						dataQualityStatus: 'INCOMPLETE',
						qualityIssueCount: 1,
						qualityIssueCodes: ['PURCHASE_ITEM_PENDING'],
						latestCollectionRunId: 90,
						lastCollectedAt: '2026-08-13T04:27:08+09:00',
						lastEnrichedAt: null,
						updatedAt: '2026-08-13T04:27:08+09:00',
						revision: '45:1786553228550',
						userPublished: false,
						exclusionStatus: 'INCLUDED',
						availableActions: ['RECOLLECT_PURCHASE_ITEMS']
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/bid-notices/45/base-amounts') {
			baseRequestCount += 1;
			if (baseFailure) {
				await route.fulfill({ status: 500, json: { isSuccess: false, message: 'unavailable' } });
				return;
			}
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 45,
						businessType: 'GOODS',
						scope: 'CLASSIFICATION',
						requestedBidClsfcNo: url.searchParams.get('bidClsfcNo'),
						publicationStatus: 'PUBLISHED',
						classificationCatalogAvailability: 'PROVIDED',
						lastCompleteSnapshotAt: '2026-08-13T04:27:08+09:00',
						sectionCollectionState: failedStaleCollectionState,
						items: [
							{ bidClsfcNo: '1', availability: 'PROVIDED', baseAmount: 8500000 },
							{ bidClsfcNo: '2', availability: 'NOT_EVALUATED', baseAmount: null }
						].filter(
							(item) =>
								!url.searchParams.get('bidClsfcNo') ||
								item.bidClsfcNo === url.searchParams.get('bidClsfcNo')
						)
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/bid-notices/45/purchase-items') {
			purchaseRequestCount += 1;
			const selectedBidClsfcNo = url.searchParams.get('bidClsfcNo');
			purchaseQueries.push(selectedBidClsfcNo);
			if (purchaseFailure) {
				await route.fulfill({ status: 500, json: { isSuccess: false, message: 'unavailable' } });
				return;
			}
			if (delayPurchaseRetry) {
				await new Promise<void>((resolve) => {
					purchaseRetryGate.release = resolve;
				});
			}
			const selectedItemCount = selectedBidClsfcNo === '1' ? 2 : selectedBidClsfcNo === '2' ? 1 : 3;
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 45,
						businessType: 'GOODS',
						status: 'HAS_ROWS',
						sectionCollectionState: completedCollectionState,
						sourceVersionAt: '2026-08-13T04:27:08+09:00',
						lastSuccessfulCollectedAt: null,
						summary: {
							itemCount: selectedItemCount,
							totalQuantity: selectedItemCount,
							totalQuantityAvailability: 'PROVIDED',
							totalAmount: null,
							totalAmountAvailability: 'NOT_APPLICABLE',
							minUnitPrice: null,
							maxUnitPrice: null,
							unitPriceRangeAvailability: 'NOT_APPLICABLE'
						},
						items: [
							{
								bidClsfcNo: '1',
								productSequenceNo: 1,
								itemClassificationNo: '53102705',
								itemClassificationName: '학생복',
								detailedItemNo: '1',
								detailedItemName: '남자학생복(동)',
								specification: '면 60%, 폴리에스터 40%',
								specificationType: 'INLINE_TEXT',
								quantity: 1,
								unit: '벌',
								unitPrice: null,
								unitPriceAvailability: 'SOURCE_NOT_PROVIDED',
								deliveryDeadline: null,
								deliveryDays: null,
								deliveryPlace: null,
								deliveryCondition: null
							},
							{
								bidClsfcNo: '1',
								productSequenceNo: 2,
								itemClassificationNo: '53102705',
								itemClassificationName: '학생복',
								detailedItemNo: '2',
								detailedItemName: '여자학생복(동)',
								specification: null,
								specificationType: 'DOCUMENT_REFERENCE',
								quantity: 1,
								unit: '벌',
								unitPrice: null,
								unitPriceAvailability: 'SOURCE_NOT_PROVIDED',
								deliveryDeadline: null,
								deliveryDays: null,
								deliveryPlace: null,
								deliveryCondition: null
							},
							{
								bidClsfcNo: '2',
								productSequenceNo: 1,
								itemClassificationNo: '53102705',
								itemClassificationName: '학생복',
								detailedItemNo: '3',
								detailedItemName: '남자학생복(하)',
								specification: null,
								specificationType: 'SOURCE_NOT_PROVIDED',
								quantity: 1,
								unit: '벌',
								unitPrice: null,
								unitPriceAvailability: 'SOURCE_NOT_PROVIDED',
								deliveryDeadline: null,
								deliveryDays: null,
								deliveryPlace: null,
								deliveryCondition: null
							}
						].filter(
							(item) => selectedBidClsfcNo === null || item.bidClsfcNo === selectedBidClsfcNo
						),
						page: 0,
						size: 50,
						totalElements: selectedItemCount,
						totalPages: 1
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/bid-notices/45/bid-results') {
			resultRequestCount += 1;
			if (resultFailure) {
				await route.fulfill({ status: 500, json: { isSuccess: false, message: 'unavailable' } });
				return;
			}
			const selectedBidClsfcNo = url.searchParams.get('bidClsfcNo');
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 45,
						sectionCollectionState: partiallyFailedStaleCollectionState,
						completeness: 'RESULTS_AVAILABLE',
						classificationStates: [
							{
								bidClsfcNo: '1',
								completeness: 'RESULTS_AVAILABLE',
								sectionCollectionState: completedCollectionState
							},
							{
								bidClsfcNo: '2',
								completeness: 'NOT_PUBLISHED',
								sectionCollectionState: completedCollectionState
							},
							{
								bidClsfcNo: '3',
								completeness: 'NOT_EVALUATED',
								sectionCollectionState: {
									...failedCollectionState,
									reasonCode: 'WAITING_FOR_RETRY'
								}
							},
							{
								bidClsfcNo: '10',
								completeness: 'NOT_EVALUATED',
								sectionCollectionState: failedStaleCollectionState
							}
						].filter(
							(state) => selectedBidClsfcNo === null || state.bidClsfcNo === selectedBidClsfcNo
						),
						noticeLevelState: {
							resultStatus: 'AWARDED',
							plannedOpenAt: '2026-08-14T06:00:00+09:00',
							recheck: null
						},
						results: [
							{
								bidResultId: 451,
								bidClsfcNo: '1',
								rbidNo: '1',
								resultStatus: 'AWARDED',
								plannedOpenAt: '2026-08-14T06:00:00+09:00',
								actualOpenAt: null,
								participantCount: null,
								openingResultMessage: null,
								openingFirstPlace: null,
								winner: {
									companyName: '테스트상사',
									businessNo: '1234567890',
									ceoName: null,
									address: null,
									phone: null,
									successfulBidAmount: 8500000,
									successfulBidRate: null,
									successfulBidDate: null
								},
								failing: null,
								rebid: null,
								recheck: null
							},
							{
								bidResultId: 450,
								bidClsfcNo: '1',
								rbidNo: '0',
								resultStatus: 'UNSUCCESSFUL',
								plannedOpenAt: '2026-08-14T06:00:00+09:00',
								actualOpenAt: '2026-08-14T06:03:00+09:00',
								participantCount: 2,
								openingResultMessage: '유찰',
								openingFirstPlace: null,
								winner: null,
								failing: { reason: '예정가격 초과' },
								rebid: null,
								recheck: null
							}
						].filter(
							(result) => selectedBidClsfcNo === null || result.bidClsfcNo === selectedBidClsfcNo
						)
					}
				}
			});
			return;
		}
		const participantMatch = url.pathname.match(
			/^\/api\/v1\/bid-notices\/45\/bid-results\/(450|451)\/participants$/
		);
		if (participantMatch) {
			participantRequestCount += 1;
			const participantResultId = participantMatch[1];
			if (!participantResultId) throw new Error('참가업체 요청의 개찰결과 ID가 없습니다.');
			participantResultIds.push(participantResultId);
			if (participantFailure) {
				await route.fulfill({ status: 500, json: { isSuccess: false, message: 'unavailable' } });
				return;
			}
			const bidResultId = Number(participantResultId);
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 45,
						bidResultId,
						bidClsfcNo: '1',
						rbidNo: bidResultId === 451 ? '1' : '0',
						participants: [],
						page: 0,
						size: 50,
						totalElements: 0,
						totalPages: 0,
						hasNext: false
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/admin/bid-notices/45') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						id: 45,
						sourceKey: { bidNtceNo: 'R26BK0045', bidNtceOrd: '00' },
						header: {
							noticeName: '업무용 노트북 구매',
							referenceNumber: null,
							bidType: 'GOODS',
							status: 'NORMAL',
							noticeChangedAt: null,
							changeReason: null,
							noticeUrl: null
						},
						amount: {
							budgetAmount: 10000000,
							estimatedPrice: 9000000,
							vatAmount: 900000,
							projectAmount: 9900000,
							projectAmountAvailability: 'PROVIDED',
							priceDecisionMethod: null,
							basePrice: null,
							baseAmountPublicationStatus: 'UNCHECKED',
							baseAmountCollectionState: notRequestedCollectionState,
							aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
							aValueCollectionState: notRequestedCollectionState,
							lowerBoundRate: null,
							lowerBoundRateStatus: 'NOT_PROVIDED',
							pureConstructionCost: null,
							pureConstructionCostAvailability: 'NOT_APPLICABLE'
						},
						procedure: {
							bidMethod: '전자입찰',
							contractMethod: 'GENERAL',
							successfulBidMethod: null,
							successfulBidMethodStandard: null,
							internationalBid: { value: false, availability: 'PROVIDED' },
							rebidAllowed: { value: null, availability: 'NOT_PROVIDED' },
							bidSecurityCreditorName: null
						},
						agencies: {
							noticeAgency: {
								name: '조달청',
								officerName: null,
								officerPhone: null,
								officerEmail: null
							},
							demandAgency: { name: '서울시', officerEmail: null },
							orderingRegionName: '서울특별시'
						},
						eligibility: {
							isLocalRestricted: false,
							isIndustryRestricted: false,
							isSiteExplanationRequired: false,
							isPqRequired: false,
							isDetailedBid: false,
							performanceCompetition: { value: null, availability: 'NOT_APPLICABLE' },
							manufacturingRestriction: { value: true, availability: 'PROVIDED' },
							mutualMarketEntry: { value: null, availability: 'NOT_APPLICABLE' },
							industries: [],
							licenseLimitStatus: 'NO_ROWS',
							participationRegionStatus: 'NO_ROWS',
							participationRegionDisplayName: '지역 제한 없음',
							participationRegions: []
						},
						jointSupply: {
							methodCode: null,
							methodName: null,
							agreementReceiptMethod: null,
							agreementReceiptType: 'NOT_REQUIRED',
							agreementDeadlineAt: null,
							agreementDeadlineAvailability: 'NOT_APPLICABLE',
							regionalMandatoryStatus: 'NOT_APPLICABLE'
						},
						schedule: {
							noticePublishedAt: '2026-08-13T04:00:00+09:00',
							bidQualificationRegistrationDeadlineAt: null,
							bidBeginAt: '2026-08-13T05:00:00+09:00',
							bidCloseAt: '2026-08-14T05:00:00+09:00',
							openAt: '2026-08-14T06:00:00+09:00'
						},
						classificationContext: {
							scope: 'CLASSIFICATION',
							selectedBidClsfcNo: url.searchParams.get('bidClsfcNo'),
							knownClassificationCount: 4,
							classifications: [
								{ bidClsfcNo: '10' },
								{ bidClsfcNo: '3' },
								{ bidClsfcNo: '2' },
								{ bidClsfcNo: '1' }
							]
						},
						originalNotice: { available: false, noticeUrl: null }
					}
				}
			});
			return;
		}

		await route.fulfill({ status: 404, json: { isSuccess: false, message: 'not found' } });
	});

	await page.goto('/bid-notices/45');
	await expect(page).not.toHaveURL(/bidClsfcNo=/);
	await expect(page.getByText('사용자 공개 전', { exact: true })).toBeVisible();
	await expect(page.getByRole('navigation', { name: '공고 분류 이동' })).toHaveCount(0);
	await page.reload();
	await expect(page).not.toHaveURL(/bidClsfcNo=/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('업무용 노트북 구매');
	const goodsProcedureSection = page.getByRole('region', { name: '입찰 절차' });
	await expect(goodsProcedureSection).toContainText('국내입찰');
	await expect(
		goodsProcedureSection.getByText('재입찰', { exact: true }).locator('..')
	).toContainText('원천 미제공');
	const goodsEligibilitySection = page.getByRole('region', { name: '참여 자격' });
	await expect(
		goodsEligibilitySection.getByText('실적경쟁', { exact: true }).locator('..')
	).toContainText('해당 없음');
	await expect(goodsEligibilitySection).toContainText('제조 자격 요구');
	await expect(
		goodsEligibilitySection.getByText('상호시장 진출', { exact: true }).locator('..')
	).toContainText('해당 없음');
	const goodsJointSupplySection = page.getByRole('region', { name: '공동수급' });
	await expect(goodsJointSupplySection).toContainText('제출 대상 아님');
	await expect(
		goodsJointSupplySection.getByText('지역의무공동도급', { exact: true }).locator('..')
	).toContainText('해당 없음');
	await page.getByRole('link', { name: '구매품목' }).click();
	const purchaseSection = page.getByRole('region', { name: '구매품목', exact: true });
	await expect(purchaseSection).toContainText('수집 완료');
	await expect(purchaseSection).toContainText(/활성 품목\s*3개/);
	await expect(purchaseSection).toContainText(/총금액\s*해당 없음/);
	await expect(purchaseSection).toContainText(/단가 범위\s*해당 없음/);
	await expect(purchaseSection).toContainText('1분류');
	await expect(purchaseSection).toContainText('기초금액 8,500,000원');
	await expect(purchaseSection).toContainText('제공됨');
	await expect(purchaseSection).toContainText('수집 실패 · 이전 데이터');
	await expect(purchaseSection).toContainText('마지막 정상 수집 2026. 08. 14. 09:02');
	await expect(purchaseSection).toContainText('2분류');
	await expect(purchaseSection).toContainText('기초금액 판정 전');
	await expect(purchaseSection).toContainText('남자학생복(동)');
	await expect(purchaseSection).toContainText('본문 제공');
	await expect(purchaseSection).toContainText('문서 참조');
	await expect(purchaseSection).toContainText('규격 원천이 제공되지 않았습니다.');
	const firstPurchaseGroup = purchaseSection.locator('article.classification-group').filter({
		has: page.getByText('1분류', { exact: true })
	});
	await firstPurchaseGroup.getByRole('link', { name: '해당 분류 공고 보기' }).click();
	await expect(page).toHaveURL(/tab=purchase-items.*bidClsfcNo=1/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('업무용 노트북 구매 [1분류]');
	await expect(purchaseSection).toContainText(/활성 품목\s*2개/);
	await expect(purchaseSection).toContainText('남자학생복(동)');
	await expect(purchaseSection).toContainText('여자학생복(동)');
	await expect(purchaseSection).not.toContainText('남자학생복(하)');
	await expect(purchaseSection.getByRole('link', { name: '해당 분류 공고 보기' })).toHaveCount(0);
	expect(purchaseQueries.at(-1)).toBe('1');
	await page.getByRole('link', { name: '전체 공고' }).click();
	await expect(page).toHaveURL(/tab=purchase-items/);
	await expect(page).not.toHaveURL(/bidClsfcNo=/);
	await expect(purchaseSection).toContainText(/활성 품목\s*3개/);
	await page.getByRole('button', { name: '구매품목 재수집' }).click();
	const dialog = page.getByRole('dialog', { name: '구매품목 재수집 요청' });
	await expect(dialog).toBeVisible();
	expect(commandCount).toBe(0);
	await dialog.getByRole('button', { name: '재수집 요청' }).click();
	await expect(page.getByText('구매품목 재수집 요청을 접수했습니다.')).toBeVisible();
	expect(commandCount).toBe(1);
	purchaseFailure = true;
	await page.getByRole('link', { name: '공고 정보' }).click();
	await page.getByRole('link', { name: '구매품목' }).click();
	await expect(purchaseSection).toContainText('구매품목을 불러오지 못했습니다.');
	await expect(purchaseSection).toContainText('1분류');
	await expect(purchaseSection).toContainText('기초금액 8,500,000원');
	await expect(purchaseSection).toContainText(
		'구매품목 조회 실패로 현재 품목을 확인할 수 없습니다.'
	);
	const baseRequestsBeforePurchaseRetry = baseRequestCount;
	purchaseFailure = false;
	delayPurchaseRetry = true;
	await purchaseSection.getByRole('button', { name: '다시 시도', exact: true }).click();
	await expect(purchaseSection).toContainText('구매품목을 불러오는 중입니다.');
	await expect.poll(() => purchaseRetryGate.release !== null).toBe(true);
	delayPurchaseRetry = false;
	if (!purchaseRetryGate.release) throw new Error('구매품목 retry gate가 열리지 않았습니다.');
	purchaseRetryGate.release();
	purchaseRetryGate.release = null;
	await expect(purchaseSection).toContainText('남자학생복(동)');
	expect(baseRequestCount).toBe(baseRequestsBeforePurchaseRetry);

	baseFailure = true;
	await page.getByRole('link', { name: '공고 정보' }).click();
	await page.getByRole('link', { name: '구매품목' }).click();
	await expect(purchaseSection).toContainText('분류별 기초금액을 불러오지 못했습니다.');
	await expect(purchaseSection).toContainText('남자학생복(동)');
	const purchaseRequestsBeforeBaseRetry = purchaseRequestCount;
	baseFailure = false;
	await purchaseSection.getByRole('button', { name: '금액 다시 시도' }).click();
	await expect(purchaseSection).toContainText('기초금액 8,500,000원');
	await expect(purchaseSection).toContainText('수집 실패 · 이전 데이터');
	expect(purchaseRequestCount).toBe(purchaseRequestsBeforeBaseRetry);

	await page.getByRole('link', { name: '개찰·낙찰' }).click();
	const resultSection = page.locator('section.results');
	await expect(resultSection).toContainText('일부 수집 실패 · 이전 데이터');
	await expect(resultSection).toContainText('일부 항목 처리 실패');
	await expect(resultSection).toContainText('이전 데이터 표시 중');
	await expect(resultSection).toContainText('공통 예정 개찰');
	await expect(resultSection).toContainText('2026. 08. 14. 06:00');
	await expect(resultSection).toContainText('1분류');
	await expect(resultSection).toContainText('8,500,000원');
	await expect(resultSection).toContainText('2분류');
	await expect(resultSection).toContainText('3분류');
	await expect(resultSection).toContainText('10분류');
	const resultClassificationRows = resultSection.locator('[data-result-classification]');
	await expect(resultClassificationRows).toHaveCount(4);
	await expect(resultClassificationRows.nth(0)).toContainText('1분류');
	await expect(resultClassificationRows.nth(0)).toContainText('결과 제공됨 · 수집 완료');
	await expect(resultClassificationRows.nth(1)).toContainText('2분류');
	await expect(resultClassificationRows.nth(1)).toContainText('결과 미공개');
	await expect(resultClassificationRows.nth(2)).toContainText('3분류');
	await expect(resultClassificationRows.nth(2)).toContainText('결과 판정 전 · 수집 실패');
	await expect(resultClassificationRows.nth(3)).toContainText('10분류');
	await expect(resultClassificationRows.nth(3)).toContainText('이전 데이터');
	const firstClassification = resultSection.getByRole('link').filter({ hasText: '1분류' });
	await firstClassification.click();
	await expect(page).toHaveURL(/tab=bid-results.*bidClsfcNo=1.*bidResultId=451/);
	const resultModal = page.getByRole('dialog', { name: '1분류 개찰·낙찰' });
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('업무용 노트북 구매');
	await expect(resultModal).toContainText('낙찰자 테스트상사');
	await expect(resultModal).toContainText('낙찰금액 8,500,000원');
	await expect(resultModal.getByRole('link', { name: '1회차' })).toBeVisible();
	await expect(resultModal.getByRole('link', { name: '1회차' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await expect(resultModal.getByRole('link', { name: '0회차' })).toBeVisible();
	participantFailure = true;
	await resultModal.getByRole('link', { name: '0회차' }).click();
	await expect(page).toHaveURL(/tab=bid-results.*bidClsfcNo=1.*bidResultId=450/);
	await expect(resultModal).toContainText('0회차 결과');
	await expect(resultModal).toContainText('유찰');
	await expect(resultModal.getByRole('link', { name: '0회차' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await expect(resultModal).toContainText('참여업체를 불러오지 못했습니다.');
	const resultRequestsBeforeParticipantRetry = resultRequestCount;
	participantFailure = false;
	await resultModal.getByRole('button', { name: '다시 시도', exact: true }).click();
	await expect(resultModal).toContainText('이 회차에 표시할 투찰 내역이 없습니다.');
	expect(participantResultIds.at(-1)).toBe('450');
	expect(resultRequestCount).toBe(resultRequestsBeforeParticipantRetry);
	const detailLink = resultModal.getByRole('link', { name: '해당 분류 상세로 이동' });
	await expect(detailLink).toHaveAttribute('href', /bidClsfcNo=1/);
	await detailLink.click();
	await expect(page).toHaveURL(/tab=bid-results.*bidClsfcNo=1/);
	await expect(page).not.toHaveURL(/bidResultId=/);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('업무용 노트북 구매 [1분류]');
	await expect(resultSection).toContainText('1분류의 회차별 결과와 투찰 내역입니다.');
	await expect(resultSection.getByRole('button', { name: '1회차' })).toBeVisible();
	await expect(resultSection.getByRole('button', { name: '0회차' })).toBeVisible();
	await expect(resultSection.getByRole('button', { name: '1회차' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(resultSection.getByRole('button', { name: '0회차' })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
	await page.setViewportSize({ width: 390, height: 844 });
	const mobileClassification = page.getByRole('combobox', { name: '현재 공고 분류' });
	await expect(mobileClassification).toHaveValue('1');
	await mobileClassification.selectOption('');
	await expect(page).toHaveURL(/tab=bid-results/);
	await expect(page).not.toHaveURL(/bidClsfcNo=/);
	await page.setViewportSize({ width: 1280, height: 900 });
	await resultSection.getByRole('link').filter({ hasText: '2분류' }).click();
	await expect(page).toHaveURL(/tab=bid-results.*bidClsfcNo=2.*resultModal=open/);
	const statusModal = page.getByRole('dialog', { name: '2분류 개찰·낙찰' });
	await expect(statusModal).toContainText('결과 미공개');
	await expect(statusModal).not.toContainText('투찰 내역');
	await statusModal.getByRole('link', { name: '닫기' }).click();
	await expect(statusModal).toHaveCount(0);
	await resultSection.getByRole('link').filter({ hasText: '3분류' }).click();
	await expect(page).toHaveURL(/tab=bid-results.*bidClsfcNo=3.*resultModal=open/);
	const failedStatusModal = page.getByRole('dialog', { name: '3분류 개찰·낙찰' });
	await expect(failedStatusModal).toContainText('결과 판정 전 · 수집 실패');
	await expect(failedStatusModal).toContainText('재시도 대기');
	await failedStatusModal.getByRole('link', { name: '닫기' }).click();
	await expect(failedStatusModal).toHaveCount(0);

	resultFailure = true;
	await page.getByRole('link', { name: '공고 정보' }).click();
	await page.getByRole('link', { name: '개찰·낙찰' }).click();
	await expect(page.getByText('개찰·낙찰 결과를 불러오지 못했습니다.')).toBeVisible();
	const participantRequestsBeforeResultRetry = participantRequestCount;
	resultFailure = false;
	await page.getByRole('button', { name: '다시 시도', exact: true }).click();
	await expect(resultSection).toContainText('1분류');
	expect(participantRequestCount).toBe(participantRequestsBeforeResultRetry);

	await page.goto('/bid-notices/45?tab=bid-results&bidClsfcNo=9&resultModal=open');
	await expect(page.getByText('결과 분류를 확인할 수 없습니다.')).toBeVisible();
	const resultRequestsBeforeInvalidRetry = resultRequestCount;
	await page.getByRole('button', { name: '다시 시도', exact: true }).click();
	await expect(page.getByText('결과 분류를 확인할 수 없습니다.')).toBeVisible();
	expect(resultRequestCount).toBe(resultRequestsBeforeInvalidRetry);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('link', { name: '해당 분류 상세로 이동' })).toHaveCount(0);

	await page.goto('/bid-notices/45?tab=bid-results&bidClsfcNo=1&bidResultId=');
	await expect(page.getByText('개찰결과 주소를 확인할 수 없습니다.')).toBeVisible();
	const resultRequestsBeforeEmptyIdRetry = resultRequestCount;
	await page.getByRole('button', { name: '다시 시도', exact: true }).click();
	expect(resultRequestCount).toBe(resultRequestsBeforeEmptyIdRetry);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('link', { name: '해당 분류 상세로 이동' })).toHaveCount(0);
});

test('renders every joint-supply state and service availability on mobile', async ({ page }) => {
	const scenarios = [
		{
			receiptType: 'ELECTRONIC',
			receiptMethod: null,
			receiptLabel: '전자 제출',
			deadlineAt: '2026-08-20T18:00:00+09:00',
			deadlineAvailability: 'PROVIDED',
			deadlineLabel: '2026. 08. 20. 18:00',
			regionalStatus: 'APPLICABLE',
			regionalLabel: '지역의무공동도급 적용'
		},
		{
			receiptType: 'MANUAL',
			receiptMethod: null,
			receiptLabel: '수기 제출',
			deadlineAt: null,
			deadlineAvailability: 'NOT_PROVIDED',
			deadlineLabel: '마감일시 원천 미제공',
			regionalStatus: 'REFER_TO_NOTICE',
			regionalLabel: '공고서 확인 필요'
		},
		{
			receiptType: 'NOT_REQUIRED',
			receiptMethod: null,
			receiptLabel: '제출 대상 아님',
			deadlineAt: null,
			deadlineAvailability: 'NOT_APPLICABLE',
			deadlineLabel: '제출 대상 아님',
			regionalStatus: 'NOT_PROVIDED',
			regionalLabel: '원천 미제공'
		},
		{
			receiptType: 'REFER_TO_NOTICE',
			receiptMethod: null,
			receiptLabel: '공고서 확인 필요',
			deadlineAt: '2026-08-20T18:00:00+09:00',
			deadlineAvailability: 'PROVIDED',
			deadlineLabel: '2026. 08. 20. 18:00',
			regionalStatus: 'NOT_APPLICABLE',
			regionalLabel: '해당 없음'
		},
		{
			receiptType: 'OTHER',
			receiptMethod: '방문 제출',
			receiptLabel: '방문 제출',
			deadlineAt: null,
			deadlineAvailability: 'NOT_PROVIDED',
			deadlineLabel: '마감일시 원천 미제공',
			regionalStatus: 'APPLICABLE',
			regionalLabel: '지역의무공동도급 적용'
		},
		{
			receiptType: 'NOT_PROVIDED',
			receiptMethod: null,
			receiptLabel: '원천 미제공',
			deadlineAt: null,
			deadlineAvailability: 'NOT_APPLICABLE',
			deadlineLabel: '제출 대상 아님',
			regionalStatus: 'REFER_TO_NOTICE',
			regionalLabel: '공고서 확인 필요'
		}
	] as const;
	let scenario: (typeof scenarios)[number] = scenarios[0];

	await page.route('**/api/v1/**', async (route) => {
		const pathname = new URL(route.request().url()).pathname;
		if (pathname === '/api/v1/admin/bid-notices/88/management-summary') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 88,
						licenseLimitStatus: 'HAS_ROWS',
						dataQualityStatus: 'HEALTHY',
						qualityIssueCount: 0,
						qualityIssueCodes: [],
						latestCollectionRunId: null,
						lastCollectedAt: null,
						lastEnrichedAt: null,
						updatedAt: '2026-08-15T10:00:00+09:00',
						revision: '88:1',
						userPublished: true,
						exclusionStatus: 'INCLUDED',
						availableActions: []
					}
				}
			});
			return;
		}
		if (pathname === '/api/v1/admin/bid-notices/88') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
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
							budgetAmount: null,
							estimatedPrice: null,
							vatAmount: null,
							projectAmount: null,
							projectAmountAvailability: 'INCOMPLETE_INPUT',
							priceDecisionMethod: null,
							basePrice: null,
							baseAmountPublicationStatus: 'UNCHECKED',
							baseAmountCollectionState: notRequestedCollectionState,
							aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
							aValueCollectionState: notRequestedCollectionState,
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
							internationalBid: { value: null, availability: 'NOT_PROVIDED' },
							rebidAllowed: { value: false, availability: 'PROVIDED' },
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
							industries: [{ name: '전문용역' }],
							licenseLimitStatus: 'HAS_ROWS',
							participationRegionStatus: 'NO_ROWS',
							participationRegionDisplayName: null,
							participationRegions: []
						},
						jointSupply: {
							methodCode: null,
							methodName: null,
							agreementReceiptMethod: scenario.receiptMethod,
							agreementReceiptType: scenario.receiptType,
							agreementDeadlineAt: scenario.deadlineAt,
							agreementDeadlineAvailability: scenario.deadlineAvailability,
							regionalMandatoryStatus: scenario.regionalStatus
						},
						schedule: {
							noticePublishedAt: null,
							bidQualificationRegistrationDeadlineAt: null,
							bidBeginAt: null,
							bidCloseAt: null,
							openAt: null
						},
						classificationContext: {
							scope: 'CLASSIFICATION',
							selectedBidClsfcNo: null,
							knownClassificationCount: 1,
							classifications: [{ bidClsfcNo: '1' }]
						},
						originalNotice: { available: false, noticeUrl: null }
					}
				}
			});
			return;
		}
		await route.fulfill({ status: 404, json: { isSuccess: false, message: 'not found' } });
	});

	await page.setViewportSize({ width: 390, height: 844 });
	for (const [index, nextScenario] of scenarios.entries()) {
		scenario = nextScenario;
		await page.goto(`/bid-notices/88?scenario=${index}`);
		const jointSupplySection = page.getByRole('region', { name: '공동수급' });
		await expect(
			jointSupplySection.getByText('협정서 접수유형', { exact: true }).locator('..')
		).toContainText(nextScenario.receiptLabel);
		await expect(
			jointSupplySection.getByText('협정서 접수마감', { exact: true }).locator('..')
		).toContainText(nextScenario.deadlineLabel);
		await expect(
			jointSupplySection.getByText('지역의무공동도급', { exact: true }).locator('..')
		).toContainText(nextScenario.regionalLabel);
	}

	const procedureSection = page.getByRole('region', { name: '입찰 절차' });
	await expect(procedureSection.getByText('국제입찰', { exact: true }).locator('..')).toContainText(
		'원천 미제공'
	);
	await expect(procedureSection).toContainText('재입찰 불허');
	const eligibilitySection = page.getByRole('region', { name: '참여 자격' });
	await expect(eligibilitySection).toContainText('실적경쟁 적용');
	await expect(eligibilitySection).toContainText('제조 자격 미요구');
	await expect(
		eligibilitySection.getByText('상호시장 진출', { exact: true }).locator('..')
	).toContainText('해당 없음');
	await expect(page.getByRole('link', { name: '구매품목' })).toBeVisible();

	const amountBox = await page.getByRole('region', { name: '입찰 금액' }).boundingBox();
	const procedureBox = await procedureSection.boundingBox();
	expect(amountBox).not.toBeNull();
	expect(procedureBox).not.toBeNull();
	expect(Math.abs((amountBox?.x ?? 0) - (procedureBox?.x ?? 0))).toBeLessThan(2);
	expect(procedureBox?.y ?? 0).toBeGreaterThanOrEqual(
		(amountBox?.y ?? 0) + (amountBox?.height ?? 0)
	);
});

test('approves an A value definition without sending an actor field', async ({ page }) => {
	let approvalBody: Record<string, unknown> | null = null;
	await page.route('**/api/v1/admin/nara/a-value-component-definitions**', async (route) => {
		if (route.request().method() === 'POST') {
			approvalBody = route.request().postDataJSON();
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						definitionId: 11,
						componentCode: 'SAFETY_COST',
						sourceAmountField: 'sftyMngcst',
						componentName: '안전관리비',
						reviewStatus: 'APPROVED',
						inclusionMode: 'ALWAYS_WHEN_A_APPLIES',
						sourceFlagField: null,
						effectiveFrom: '2026-07-01T00:00:00+09:00',
						effectiveTo: null,
						firstSeenAt: '2026-07-29T00:00:00Z',
						reprocessRequestId: 21,
						duplicate: false
					}
				}
			});
			return;
		}

		await route.fulfill({
			json: {
				isSuccess: true,
				data: [
					{
						definitionId: 11,
						componentCode: null,
						sourceAmountField: 'sftyMngcst',
						componentName: null,
						reviewStatus: 'NEEDS_REVIEW',
						inclusionMode: null,
						sourceFlagField: null,
						effectiveFrom: null,
						effectiveTo: null,
						firstSeenAt: '2026-07-29T00:00:00Z',
						reprocessRequestId: null,
						duplicate: false
					}
				]
			}
		});
	});

	await page.goto('/a-value-reviews');
	await expect(page.getByLabel('1페이지')).toBeVisible();
	await page.getByText('승인 정보 입력').click();
	await page.getByLabel('구성요소 코드').fill('SAFETY_COST');
	await page.getByLabel('구성요소 이름').fill('안전관리비');
	await page.getByLabel('적용 시작').fill('2026-07-01T00:00');
	await page.getByLabel('공식 출처').fill('조달청 업무 기준');
	await page.getByRole('button', { name: '승인 및 재처리' }).click();

	await expect(page.getByText('정의를 승인하고 재처리를 요청했습니다.')).toBeVisible();
	expect(approvalBody).not.toHaveProperty('approvedBy');
});

test('shows failed payload details and submits one reprocess command', async ({ page }) => {
	let commandCount = 0;
	await page.route('**/api/v1/admin/**', async (route) => {
		const url = new URL(route.request().url());

		if (url.pathname.endsWith('/processing-jobs/31/reprocess')) {
			commandCount += 1;
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						processingJobId: 31,
						status: 'RECEIVED',
						auditEventId: 9,
						duplicate: false
					}
				}
			});
			return;
		}

		if (url.pathname.endsWith('/processing-jobs/31/item-failures')) {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						items: [
							{
								failureId: 4,
								itemIndex: 2,
								sourceItemKey: 'R26BK0007-00',
								errorCode: 'INVALID_AMOUNT',
								field: 'basePrice',
								message: '기초금액 형식이 올바르지 않습니다.',
								resolutionStatus: 'UNRESOLVED',
								createdAt: '2026-07-29T00:00:00Z'
							}
						],
						page: 0,
						size: 20,
						totalElements: 1,
						totalPages: 1,
						hasNext: false
					}
				}
			});
			return;
		}

		if (url.pathname.endsWith('/audit-events')) {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						items: [],
						page: 0,
						size: 20,
						totalElements: 0,
						totalPages: 0,
						hasNext: false
					}
				}
			});
			return;
		}

		if (url.pathname.endsWith('/processing-jobs/31')) {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						processingJobId: 31,
						collectionRunId: 101,
						payloadType: 'BASE_AMOUNT',
						pageNo: 2,
						status: 'FAILED',
						processingAttemptCount: 3,
						itemCount: 10,
						succeededItemCount: 8,
						failedItemCount: 1,
						excludedItemCount: 1,
						updatedAt: '2026-07-29T00:10:00Z',
						errorMessage: '한 item 처리 실패',
						requestKey: 'base-amount-101-2',
						collectionOperation: 'BASE_AMOUNT',
						processingStartedAt: '2026-07-29T00:05:00Z',
						nextRetryAt: null,
						processedAt: '2026-07-29T00:10:00Z',
						createdAt: '2026-07-29T00:00:00Z',
						rawPayload: {
							sourceEndpoint: 'getBidPblancListInfoServc',
							querySummary: 'pageNo=2',
							receivedAt: '2026-07-29T00:00:00Z',
							preview: '{"items":[{"bidNtceNo":"R26BK0007"}]}',
							truncated: false
						}
					}
				}
			});
			return;
		}

		await route.fulfill({ status: 404, json: { isSuccess: false, message: 'not found' } });
	});

	await page.goto('/failed-jobs/31');
	await expect(page.getByText('기초금액 형식이 올바르지 않습니다.')).toBeVisible();
	await page.getByLabel('재처리 사유').fill('원인 수정 완료');
	await page.getByRole('button', { name: '실패 Job 재처리' }).dblclick();
	await expect(page.getByText('재처리 요청을 접수했습니다.')).toBeVisible();
	expect(commandCount).toBe(1);
});

test('shows the region mapping operations workspace without calling unsupported views', async ({
	page
}) => {
	let listRequestCount = 0;
	await page.route('**/api/v1/admin/region-search-mappings**', async (route) => {
		const url = new URL(route.request().url());
		if (url.pathname !== '/api/v1/admin/region-search-mappings') {
			await route.fallback();
			return;
		}

		listRequestCount += 1;
		expect(url.searchParams.get('reviewStatus')).toBe('NEEDS_REVIEW');
		await route.fulfill({
			json: {
				isSuccess: true,
				data: {
					items: [
						{
							mappingId: 77,
							mappingKey: 'SEOUL_OLD_TO_NEW',
							searchRegion: { id: 1, code: '11', name: '서울특별시' },
							targetRegion: { id: 2, code: '11010', name: '옛 서울시' },
							includeDescendants: true,
							relationType: 'RENAMED_OR_RECODED',
							confidence: 'HIGH',
							reviewStatus: 'NEEDS_REVIEW',
							autoApply: false,
							validFrom: '2026-01-01T00:00:00Z',
							validTo: null,
							source: '행정구역 변경 고시',
							evidenceCount: 1,
							updatedAt: '2026-07-29T00:00:00Z'
						}
					],
					page: 0,
					size: 20,
					totalElements: 206,
					totalPages: 11,
					hasNext: true
				}
			}
		});
	});

	await page.goto('/region-mappings');

	await expect(page.getByRole('heading', { name: '데이터셋 현황' })).toBeVisible();
	await expect(page.getByRole('link', { name: '현황·구성' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	expect(listRequestCount).toBe(0);
	await page.getByRole('link', { name: '검토 대기' }).click();
	await expect(page.getByText('전체 206건', { exact: true }).first()).toBeVisible();
	await expect(page.getByRole('link', { name: /검토 대기/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
	const mappingRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: '서울특별시 → 옛 서울시' }) });
	await expect(mappingRow).toContainText('검색 미적용');
	await expect(mappingRow).toContainText('현재 유효');
	await expect(page.getByLabel('2페이지')).toBeVisible();

	await page.getByRole('link', { name: /현재 적용/ }).click();
	await expect(page.getByText('현재 적용 조회 API 연결 전입니다.')).toBeVisible();
	await page.getByRole('link', { name: /전체 매핑/ }).click();
	await expect(page.getByText('전체 매핑 조회 API 연결 전입니다.')).toBeVisible();
	await page.getByRole('link', { name: /버전 기록/ }).click();
	await expect(page.getByText('버전 기록 조회 API 연결 전입니다.')).toBeVisible();
	expect(listRequestCount).toBe(1);
});

test('reviews region mapping evidence and approves search expansion', async ({ page }) => {
	let approved = false;
	let approvalBody: Record<string, unknown> | null = null;
	await page.route('**/api/v1/admin/region-search-mappings/77**', async (route) => {
		if (route.request().method() === 'POST') {
			approved = true;
			approvalBody = route.request().postDataJSON();
		}
		await route.fulfill({
			json: {
				isSuccess: true,
				data: {
					mappingId: 77,
					mappingKey: 'SEOUL_OLD_TO_NEW',
					searchRegion: { id: 1, code: '11', name: '서울특별시' },
					targetRegion: { id: 2, code: '11010', name: '옛 서울시' },
					includeDescendants: true,
					relationType: 'RENAMED_OR_RECODED',
					confidence: 'HIGH',
					reviewStatus: approved ? 'APPROVED' : 'NEEDS_REVIEW',
					autoApply: approved,
					validFrom: null,
					validTo: null,
					source: '행정구역 변경 고시',
					sourceDetail: '공식 고시 제2026-1호',
					evidenceCount: 1,
					note: null,
					updatedAt: '2026-07-29T00:00:00Z',
					evidences: [
						{
							evidenceId: 8,
							evidenceNo: 1,
							source: '행정안전부',
							confidence: 'HIGH',
							relationType: 'RENAMED_OR_RECODED',
							detail: '공식 코드 변경표에서 후계 관계를 확인했습니다.',
							sourceFile: 'region-change.csv',
							sourceRow: 12,
							linkNumber: null,
							oldCode: '11010',
							newCode: '11',
							successorCode: '11',
							route: '서울특별시 → 옛 서울시',
							note: null
						}
					]
				}
			}
		});
	});

	await page.goto('/region-mappings/77');
	await expect(page.getByText('공식 코드 변경표에서 후계 관계를 확인했습니다.')).toBeVisible();
	await expect(page.getByText('검색 미적용')).toBeVisible();
	await expect(page.getByText('현재 유효')).toBeVisible();
	await expect(page.getByText('2026. 07. 29. 09:00')).toBeVisible();
	await page.getByLabel('처리 사유').fill('   ');
	await page.getByRole('button', { name: '승인', exact: true }).click();
	await expect(page.getByText('처리 사유를 입력해 주세요.')).toBeVisible();
	expect(approved).toBe(false);
	await page.getByLabel('처리 사유').fill('공식 고시 대조 완료');
	await page.getByRole('button', { name: '승인', exact: true }).click();
	await expect(page.getByText('검색 매핑을 승인했습니다.')).toBeVisible();
	await expect(page.getByText('검색 적용 중', { exact: true })).toBeVisible();
	await expect(page.getByRole('heading', { name: '검토 완료' })).toBeVisible();
	expect(approved).toBe(true);
	expect(approvalBody).toEqual({ reason: '공식 고시 대조 완료' });
});

test('navigates the planned administrator operations workspaces', async ({ page }) => {
	await page.goto('/manual-collections');
	await expect(page.getByRole('heading', { name: '수동 수집' })).toBeVisible();
	await expect(page.getByText('MCR-20260805-0042')).toBeVisible();
	await expect(page.getByLabel('1페이지')).toBeVisible();
	await page.getByRole('button', { name: '새 수집 요청' }).click();
	await expect(page.getByRole('dialog', { name: '새 수집 요청' })).toBeVisible();
	await page.getByRole('button', { name: '닫기' }).click();
	await expect(page.getByRole('dialog', { name: '새 수집 요청' })).toHaveCount(0);

	await page.goto('/license-mappings');
	await expect(page.getByRole('heading', { name: '업종·면허 매핑' })).toBeVisible();
	await expect(page.getByLabel('1페이지')).toBeVisible();
	await page.getByRole('link', { name: '정보통신공사업(구내통신)' }).click();
	await expect(page.getByRole('heading', { name: '원문 근거' })).toBeVisible();
	await expect(page.getByText('표준 업종명 완전 포함')).toBeVisible();

	await page.goto('/data-quality');
	await expect(page.getByRole('heading', { name: '데이터 품질' })).toBeVisible();
	await expect(page.getByRole('table').getByText('발표 시각 경과 후 기초금액 없음')).toBeVisible();
	await expect(page.getByLabel('1페이지')).toBeVisible();

	await page.goto('/admin-access');
	await expect(page.getByLabel('1페이지')).toBeVisible();
	await page.getByRole('button', { name: '역할·권한' }).click();
	await expect(page.getByRole('heading', { name: '최고 관리자' })).toBeVisible();

	await page.goto('/operation-policies');
	await expect(page.getByRole('heading', { name: '운영 정책' })).toBeVisible();
	await expect(page.getByText('지수 백오프')).toBeVisible();

	await page.goto('/incidents');
	await expect(page.getByRole('heading', { name: '장애·알림' })).toBeVisible();
	await expect(page.getByText('나라장터 면허 제한 원문 수집 실패율 증가')).toBeVisible();
	await expect(page.getByLabel('1페이지')).toBeVisible();
});

test('reviews a bid analysis company from list to detail', async ({ page }) => {
	await page.goto('/bid-companies');
	await expect(page.getByRole('heading', { name: '입찰 분석업체' })).toBeVisible();
	await expect(page.getByText('Figma 기획 기반 샘플')).toBeVisible();
	const companyRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: /브이원 비드/ }) });
	await expect(companyRow).toContainText('1.5%');
	await expect(companyRow).toContainText('낙찰 48건');
	await expect(page.getByLabel('1페이지')).toBeVisible();
	await page.getByRole('link', { name: /브이원 비드/ }).click();
	await expect(page.getByRole('heading', { name: '브이원 비드' })).toBeVisible();
	await page.getByRole('link', { name: /인증 서류/ }).click();
	const documentsSection = page
		.getByRole('heading', { name: '인증 서류' })
		.locator('..')
		.locator('..')
		.locator('..');
	await expect(documentsSection.getByText('사업자등록증', { exact: true }).first()).toBeVisible();
	await page.getByRole('link', { name: '계약·운영' }).click();
	await expect(page.getByRole('heading', { name: '최근 고객 계약' })).toBeVisible();
	await page.getByRole('button', { name: '노출 중지' }).click();
	await expect(page.getByText('프로필 노출 중지 명령 화면은 준비되었습니다.')).toBeVisible();
});

test('tracks a construction company notice interest through detail tabs', async ({ page }) => {
	await page.goto('/client-companies');
	await expect(page.getByRole('heading', { name: '시공회사', exact: true })).toBeVisible();
	const companyRow = page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: /파인엠이에스/ }) });
	await expect(companyRow).toContainText('관심 1건');
	await expect(page.getByLabel('1페이지')).toBeVisible();
	await page.getByRole('link', { name: /파인엠이에스/ }).click();
	await expect(page.getByRole('heading', { name: '(주)파인엠이에스' })).toBeVisible();
	await page.getByRole('link', { name: /관심 공고/ }).click();
	await expect(page.getByRole('heading', { name: '관심·최근 조회 공고' })).toBeVisible();
	await expect(page.getByText('OO초등학교 정보통신시설 개선공사')).toBeVisible();
	await expect(page.getByText('보유 면허 일치').first()).toBeVisible();
	await expect(page.getByText('A값').first()).toBeVisible();
	await page.getByRole('link', { name: '추천 조건' }).click();
	await expect(page.getByRole('heading', { name: '추천 포함 조건' })).toBeVisible();
	await expect(page.getByText('금속창호, 시설개선, 정보통신, 학교')).toBeVisible();
});
