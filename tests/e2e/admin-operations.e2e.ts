import { expect, test } from '@playwright/test';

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
						dataQualityStatus: 'HEALTHY',
						qualityIssueCount: 0,
						qualityIssueCodes: [],
						latestCollectionRunId: 10,
						lastCollectedAt: '2026-08-13T04:27:08+09:00',
						lastEnrichedAt: '2026-08-13T04:27:25+09:00',
						updatedAt: '2026-08-13T04:27:08+09:00',
						revision: '7:1786553228550',
						exclusionStatus: 'INCLUDED',
						availableActions: ['RECOLLECT_BASE_AMOUNT', 'RECOLLECT_A_VALUE']
					}
				}
			});
			return;
		}
		if (url.pathname.endsWith('/bid-notices/7')) {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						id: 7,
						sourceKey: { bidNtceNo: 'R26BK0007', bidNtceOrd: '00' },
						header: {
							noticeName: '시청사 환경개선공사',
							bidType: 'CONSTRUCTION',
							status: 'NORMAL',
							noticeUrl: 'https://www.g2b.go.kr/example'
						},
						amount: {
							budgetAmount: 120000000,
							estimatedPrice: 110000000,
							basePrice: null,
							baseAmountPublicationStatus: 'UNCHECKED',
							aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
							lowerBoundRate: 87.745,
							pureConstructionCost: 90000000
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
							isJointVentureMandatory: false,
							isPqRequired: false,
							isPerformanceRecordRequired: false,
							isCrossMarketAllowed: false,
							isDetailedBid: false,
							bidMethod: '전자입찰',
							contractMethod: 'LIMITED',
							successfulBidMethod: '적격심사',
							jointVentureMethod: null,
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
						schedule: {
							noticePublishedAt: '2026-07-28T09:00:00+09:00',
							bidQualificationRegistrationDeadlineAt: null,
							bidBeginAt: '2026-07-29T10:00:00+09:00',
							bidCloseAt: '2026-07-31T10:00:00+09:00',
							openAt: '2026-07-31T11:00:00+09:00'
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
							management: {
								dataQualityStatus: 'HEALTHY',
								qualityIssueCount: 0,
								qualityIssueCodes: [],
								latestCollectionRunId: 10,
								lastCollectedAt: '2026-08-13T04:27:08+09:00',
								lastEnrichedAt: '2026-08-13T04:27:25+09:00',
								updatedAt: '2026-08-13T04:27:08+09:00',
								revision: '7:1786553228550',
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
	await expect(noticeRow).toContainText('기초금액 확인 전');
	await expect(noticeRow).toContainText('A값 기초금액 대기');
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
	await expect(page.getByRole('link', { name: '구매품목' })).toHaveCount(0);
	await expect(page.getByText('실내건축공사업')).toBeVisible();
	await expect(page.getByText('매핑 검토 필요')).toBeVisible();
	await expect(page.getByRole('link', { name: '목록으로' })).toHaveAttribute('href', /keyword=/);
});

test('confirms a purchase item recollection before submitting the command', async ({ page }) => {
	let commandCount = 0;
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
						dataQualityStatus: 'INCOMPLETE',
						qualityIssueCount: 1,
						qualityIssueCodes: ['PURCHASE_ITEM_PENDING'],
						latestCollectionRunId: 90,
						lastCollectedAt: '2026-08-13T04:27:08+09:00',
						lastEnrichedAt: null,
						updatedAt: '2026-08-13T04:27:08+09:00',
						revision: '45:1786553228550',
						exclusionStatus: 'INCLUDED',
						availableActions: ['RECOLLECT_PURCHASE_ITEMS']
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/bid-notices/45/purchase-items') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						bidNoticeId: 45,
						businessType: 'GOODS',
						status: 'NO_ROWS',
						sourceVersionAt: '2026-08-13T04:27:08+09:00',
						lastSuccessfulCollectedAt: null,
						summary: {
							itemCount: 0,
							totalQuantity: null,
							totalAmount: null,
							minUnitPrice: null,
							maxUnitPrice: null
						},
						items: [],
						page: 0,
						size: 50,
						totalElements: 0,
						totalPages: 0
					}
				}
			});
			return;
		}
		if (url.pathname === '/api/v1/bid-notices/45') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						id: 45,
						sourceKey: { bidNtceNo: 'R26BK0045', bidNtceOrd: '00' },
						header: {
							noticeName: '업무용 노트북 구매',
							bidType: 'GOODS',
							status: 'NORMAL',
							noticeChangedAt: null,
							changeReason: null,
							noticeUrl: null
						},
						amount: {
							budgetAmount: 10000000,
							estimatedPrice: 9000000,
							basePrice: null,
							baseAmountPublicationStatus: 'UNCHECKED',
							aValueAcquisitionStatus: 'WAITING_BASE_AMOUNT',
							lowerBoundRate: null,
							pureConstructionCost: null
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
							isJointVentureMandatory: false,
							isPqRequired: false,
							isPerformanceRecordRequired: false,
							isCrossMarketAllowed: false,
							isDetailedBid: false,
							bidMethod: '전자입찰',
							contractMethod: 'GENERAL',
							successfulBidMethod: null,
							jointVentureMethod: null,
							industries: [],
							licenseLimitStatus: 'NO_ROWS',
							participationRegionStatus: 'NO_ROWS',
							participationRegionDisplayName: '지역 제한 없음',
							participationRegions: []
						},
						schedule: {
							noticePublishedAt: '2026-08-13T04:00:00+09:00',
							bidQualificationRegistrationDeadlineAt: null,
							bidBeginAt: '2026-08-13T05:00:00+09:00',
							bidCloseAt: '2026-08-14T05:00:00+09:00',
							openAt: '2026-08-14T06:00:00+09:00'
						},
						originalNotice: { available: false, noticeUrl: null }
					}
				}
			});
			return;
		}

		await route.fulfill({ status: 404, json: { isSuccess: false, message: 'not found' } });
	});

	await page.goto('/bid-notices/45?tab=purchase-items');
	await page.getByRole('button', { name: '구매품목 재수집' }).click();
	const dialog = page.getByRole('dialog', { name: '구매품목 재수집 요청' });
	await expect(dialog).toBeVisible();
	expect(commandCount).toBe(0);
	await dialog.getByRole('button', { name: '재수집 요청' }).click();
	await expect(page.getByText('구매품목 재수집 요청을 접수했습니다.')).toBeVisible();
	expect(commandCount).toBe(1);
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
