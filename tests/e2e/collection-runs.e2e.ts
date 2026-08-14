import { expect, test, type Page } from '@playwright/test';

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
	collectionRunId: 101,
	collectionRunKey: 'nara-20260729-1000-1010-incremental',
	collectionMode: 'INCREMENTAL',
	windowStart: '2026-07-29T01:00:00Z',
	windowEnd: '2026-07-29T01:10:00Z',
	status: 'RUNNING',
	startedAt: '2026-07-29T01:11:00Z',
	completedAt: null,
	operations: [
		{ operation: 'BID_NOTICE_LIST', status: 'COMPLETED' },
		{ operation: 'LICENSE_LIMIT', status: 'RUNNING' },
		{ operation: 'PARTICIPATION_REGION', status: 'PENDING' },
		{ operation: 'BASE_AMOUNT', status: 'PARTIALLY_FAILED' }
	],
	jobSummary
};

const listResponse = {
	isSuccess: true,
	data: {
		items: [run],
		page: 0,
		size: 20,
		totalElements: 48,
		totalPages: 3,
		hasNext: true,
		summary: {
			totalRunCount: 48,
			runningRunCount: 1,
			activeJobCount: 3,
			attentionRequiredRunCount: 2
		}
	}
};

const collectionRunDetailResponse = {
	isSuccess: true,
	data: {
		...run,
		errorMessage: null,
		operations: run.operations.map((operation) => ({
			...operation,
			totalCount: 120,
			fetchedCount: 120,
			sourcePayloadCount: 4,
			startedAt: '2026-07-29T01:11:00Z',
			completedAt: operation.status === 'RUNNING' ? null : '2026-07-29T01:14:00Z',
			errorCode: operation.status === 'PARTIALLY_FAILED' ? null : null,
			errorMessage:
				operation.status === 'PARTIALLY_FAILED' ? '일부 A값 구성요소를 해석하지 못했습니다.' : null,
			jobSummary
		}))
	}
};

const processingJobListResponse = {
	isSuccess: true,
	data: {
		items: [
			{
				processingJobId: 9001,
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
	}
};

async function mockAdminApi(page: Page) {
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		const url = new URL(route.request().url());

		if (url.pathname.endsWith('/collection-runs/101/jobs')) {
			await route.fulfill({ json: processingJobListResponse });
			return;
		}

		if (url.pathname.endsWith('/collection-runs/101')) {
			await route.fulfill({ json: collectionRunDetailResponse });
			return;
		}

		await route.fulfill({ json: listResponse });
	});
}

test('shows real collection aggregates and opens run details', async ({ page }) => {
	await mockAdminApi(page);
	await page.goto('/');

	await expect(page.getByRole('heading', { name: '시스템 개요' })).toBeVisible();
	await expect(page.getByText('48', { exact: true })).toBeVisible();
	const runRow = page.getByRole('row').filter({ hasText: '#101' });
	await expect(runRow.getByText('공고 · 완료', { exact: true })).toBeVisible();
	await expect(runRow.getByText('면허 제한 · 처리 중', { exact: true })).toBeVisible();
	await expect(runRow.getByText('2 성공', { exact: true })).toBeVisible();
	await expect(runRow.getByText('1 처리 중', { exact: true })).toBeVisible();
	await expect(runRow.getByText('1 부분 처리', { exact: true })).toBeVisible();
	await expect(runRow.getByText('0 실패', { exact: true })).toBeVisible();

	await page.getByRole('link', { name: '#101' }).click();

	await expect(page.getByRole('heading', { name: '실행 #101' })).toBeVisible();
	await expect(page.getByRole('heading', { name: '작업별 처리 상태' })).toBeVisible();
	const jobRow = page.getByRole('row').filter({ hasText: '#9001' });
	await expect(jobRow).toBeVisible();
	await expect(jobRow.getByText('부분 처리', { exact: true })).toBeVisible();
});

test('sends list status filters to the admin API', async ({ page }) => {
	let requestedStatus: string | null = null;
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		requestedStatus = new URL(route.request().url()).searchParams.get('status');
		await route.fulfill({ json: listResponse });
	});

	await page.goto('/collection-runs?status=FAILED');

	await expect(page.getByRole('heading', { name: '수집 실행', exact: true })).toBeVisible();
	expect(requestedStatus).toBe('FAILED');
	await expect(page.getByRole('combobox', { name: '전체 상태' })).toHaveValue('FAILED');
});

test('shows a recoverable API error state', async ({ page }) => {
	let requestCount = 0;
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		requestCount += 1;
		if (requestCount === 1) {
			await route.fulfill({
				status: 503,
				json: {
					isSuccess: false,
					data: null,
					code: 'A503',
					message: '수집 조회 서비스가 잠시 응답하지 않습니다.',
					traceId: 'trace-503'
				}
			});
			return;
		}
		await route.fulfill({ json: listResponse });
	});

	await page.goto('/');
	await expect(
		page.getByRole('heading', { name: '운영 데이터를 불러오지 못했습니다.' })
	).toBeVisible();

	await page.getByRole('button', { name: '다시 시도' }).click();
	await expect(page.getByText('48', { exact: true })).toBeVisible();
});

test('keeps collection navigation available on mobile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		await route.fulfill({
			json: {
				...listResponse,
				data: { ...listResponse.data, items: [], totalElements: 0, totalPages: 0 }
			}
		});
	});

	await page.goto('/');

	await page.getByRole('button', { name: '관리자 메뉴' }).click();
	const navigation = page.getByRole('navigation', { name: '관리자 메뉴' });
	await expect(navigation.getByRole('link', { name: '시스템 개요' })).toBeVisible();
	await expect(navigation.getByRole('link', { name: '수집 실행' })).toBeVisible();
	await expect(page.getByRole('heading', { name: '아직 수집 실행이 없습니다.' })).toBeVisible();
});

test('does not mislabel omitted operations as pending', async ({ page }) => {
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		await route.fulfill({
			json: {
				...listResponse,
				data: {
					...listResponse.data,
					items: [
						{
							...run,
							operations: [{ operation: 'BID_NOTICE_LIST', status: 'COMPLETED' }]
						}
					]
				}
			}
		});
	});

	await page.goto('/');

	const runRow = page.getByRole('row').filter({ hasText: '#101' });
	await expect(runRow.getByText('면허 제한 · 미등록', { exact: true })).toBeVisible();
	await expect(runRow.getByText('참가 지역 · 미등록', { exact: true })).toBeVisible();
	await expect(runRow.getByText('기초 금액 · 미등록', { exact: true })).toBeVisible();
});

test('keeps run details visible when only the jobs request fails', async ({ page }) => {
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		const url = new URL(route.request().url());

		if (url.pathname.endsWith('/collection-runs/101/jobs')) {
			await route.fulfill({
				status: 503,
				json: {
					isSuccess: false,
					data: null,
					code: 'A503',
					message: 'Job 조회가 잠시 응답하지 않습니다.'
				}
			});
			return;
		}

		await route.fulfill({ json: collectionRunDetailResponse });
	});

	await page.goto('/collection-runs/101');

	await expect(page.getByRole('heading', { name: '실행 #101' })).toBeVisible();
	await expect(page.getByRole('heading', { name: '작업별 처리 상태' })).toBeVisible();
	await expect(
		page.getByRole('heading', { name: '운영 데이터를 불러오지 못했습니다.' })
	).toBeVisible();
	await expect(page.getByText('Job 조회가 잠시 응답하지 않습니다.')).toBeVisible();
});

test('recovers an out-of-range collection run page', async ({ page }) => {
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		const requestedPage = new URL(route.request().url()).searchParams.get('page');
		await route.fulfill({
			json:
				requestedPage === '999'
					? {
							...listResponse,
							data: { ...listResponse.data, items: [], page: 999 }
						}
					: listResponse
		});
	});

	await page.goto('/collection-runs?page=999');
	await expect(
		page.getByRole('heading', { name: '요청한 페이지를 찾을 수 없습니다.' })
	).toBeVisible();

	await page.getByRole('button', { name: '첫 페이지로' }).click();
	await expect(page.getByRole('link', { name: '#101' })).toBeVisible();
	await expect(page).not.toHaveURL(/page=999/);
});

test('recovers an out-of-range processing job page', async ({ page }) => {
	await page.route('**/api/v1/admin/nara/collection-runs**', async (route) => {
		const url = new URL(route.request().url());

		if (url.pathname.endsWith('/collection-runs/101/jobs')) {
			await route.fulfill({
				json:
					url.searchParams.get('page') === '999'
						? {
								...processingJobListResponse,
								data: { ...processingJobListResponse.data, items: [], page: 999 }
							}
						: processingJobListResponse
			});
			return;
		}

		await route.fulfill({ json: collectionRunDetailResponse });
	});

	await page.goto('/collection-runs/101?jobPage=999');
	await expect(
		page.getByRole('heading', { name: '요청한 Job 페이지를 찾을 수 없습니다.' })
	).toBeVisible();

	await page.getByRole('button', { name: '첫 페이지로' }).click();
	await expect(page.getByText('#9001')).toBeVisible();
	await expect(page).not.toHaveURL(/jobPage=999/);
});
