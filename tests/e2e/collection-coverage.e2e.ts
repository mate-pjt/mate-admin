import { expect, test, type Page, type Route } from '@playwright/test';

const sessionPath = '/api/v1/admin/auth/session';
async function sessionFixture(
	page: Page,
	permissions = ['COLLECTION_RUN_READ', 'MANUAL_COLLECTION_OPERATE']
) {
	await page.route(`**${sessionPath}`, (route) =>
		route.fulfill({
			json: {
				isSuccess: true,
				data: {
					user: { id: 'coverage-test', name: '검증 관리자', email: 'coverage@example.invalid' },
					roles: ['ADMIN'],
					permissions,
					csrfToken: 'fixture-csrf',
					expiresAt: null
				}
			}
		})
	);
}

const operations: Record<string, string> = {
	CONSTRUCTION: 'GET_BID_PBLANC_LIST_INFO_CNSTWK',
	GOODS: 'GET_BID_PBLANC_LIST_INFO_THNG',
	SERVICE: 'GET_BID_PBLANC_LIST_INFO_SERVC'
};
function groups(business: string | null) {
	return (business ? [operations[business]] : Object.values(operations)).flatMap(
		(sourceOperation) =>
			['REGISTERED_AT', 'CHANGED_AT'].map((queryType) => ({ sourceOperation, queryType }))
	);
}
function context(startDate: string, endDate: string, business: string | null) {
	return {
		timeZone: 'Asia/Seoul',
		asOf: '2026-09-11T01:00:00.123456789Z',
		selection: { startDate, endDate, expectedGroups: groups(business) },
		operationalConfigured: false,
		autoRecoveryConfigured: false,
		graceSeconds: null
	};
}
function rangeData(startDate: string, endDate: string, business: string | null) {
	const dates: string[] = [];
	for (let time = Date.parse(startDate); time <= Date.parse(endDate); time += 86_400_000)
		dates.push(new Date(time).toISOString().slice(0, 10));
	return {
		...context(startDate, endDate, business),
		days: dates.reverse().map((date) => ({
			date,
			listCoverage: {
				operation: 'BID_NOTICE_LIST',
				coverageStatus: 'MISSING',
				managedDurationSeconds: 86400 * groups(business).length,
				eligibleDurationSeconds: 86400 * groups(business).length,
				coveredDurationSeconds: 0,
				missingDurationSeconds: 86400 * groups(business).length,
				activeAttemptCount: 0
			},
			detailAcquisition: { status: 'UNKNOWN', counts: null }
		}))
	};
}
function dayData(date: string, business: string | null, unknownOperation = false) {
	const start = Date.parse(`${date}T00:00:00+09:00`);
	const iso = (index: number) => new Date(start + index * 1_800_000).toISOString();
	const verifiedAt = new Date(start + 3_600_000).toISOString();
	return {
		...context(date, date, business),
		date,
		evidence: [
			{
				...groups(business)[0],
				evidenceId: 'proof-42',
				runId: 42,
				windowStart: iso(0),
				windowEndExclusive: iso(1),
				verifiedAt,
				pageCount: 1,
				totalCount: 0
			}
		],
		slots: Array.from({ length: 48 }, (_, index) => ({
			windowStart: iso(index),
			windowEndExclusive: iso(index + 1),
			listCoverage: {
				operation: unknownOperation && index === 0 ? 'FUTURE_OPERATION' : 'BID_NOTICE_LIST',
				coverageStatus: index === 0 ? (unknownOperation ? 'VERIFIED' : 'PARTIAL') : 'MISSING',
				scopeStatus: 'FULL',
				hasGracePeriod: false,
				hasFuturePeriod: false,
				activeAttemptCount: 0,
				groups: groups(business).map((group, groupIndex) => {
					const certified = index === 0 && groupIndex === 0;
					const interval = { start: iso(index), endExclusive: iso(index + 1) };
					return {
						...group,
						coverageStatus: certified ? 'VERIFIED' : 'MISSING',
						managedIntervals: [interval],
						eligibleIntervals: [interval],
						coveredIntervals: certified ? [{ ...interval, evidenceIds: ['proof-42'] }] : [],
						missingIntervals: certified ? [] : [interval],
						graceIntervals: [] as { start: string; endExclusive: string }[],
						futureIntervals: [] as { start: string; endExclusive: string }[],
						activeAttemptCount: 0,
						unverifiedAttempt: null,
						latestAttempt: certified
							? {
									runId: 42,
									status: 'FAILED',
									startedAt: iso(0),
									windowStart: iso(0),
									windowEndExclusive: iso(1)
								}
							: null,
						lastSuccess: certified ? { evidenceId: 'proof-42', verifiedAt } : null
					};
				})
			},
			detailAcquisition: { status: 'UNKNOWN', counts: null }
		})).reverse()
	};
}
async function mockCoverage(page: Page, unknownOperation = false) {
	await page.route('**/api/v1/admin/nara/collection-coverage**', async (route) => {
		const url = new URL(route.request().url());
		const business = url.searchParams.get('businessType');
		const data = url.pathname.includes('/days/')
			? dayData(url.pathname.split('/').at(-1)!, business, unknownOperation)
			: rangeData(url.searchParams.get('startDate')!, url.searchParams.get('endDate')!, business);
		await route.fulfill({ json: { isSuccess: true, data } });
	});
}

test.beforeEach(async ({ page }) => {
	// 이 구현 검증에서 실제 Backend 및 나라장터 요청은 어떤 것도 허용하지 않는다.
	await page.route(
		(url) => url.pathname.startsWith('/api/'),
		(route) => route.abort()
	);
	await sessionFixture(page);
	await page.route('**/api/v1/admin/nara/range-collection-requests?*', (route) => {
		const params = new URL(route.request().url()).searchParams;
		return route.fulfill({
			json: {
				isSuccess: true,
				data: {
					items: [],
					totalElements: 0,
					totalPages: 0,
					page: Number(params.get('page') ?? 0),
					size: Number(params.get('size') ?? 20)
				}
			}
		});
	});
});

test('sorts shuffled dates and slots and retains failed-run certification and source zero rows', async ({
	page
}) => {
	await mockCoverage(page);
	await page.goto(
		'/collection-coverage?startDate=2026-09-09&endDate=2026-09-10&businessType=CONSTRUCTION'
	);
	// 개발 서버의 listen과 SPA 데이터 렌더 준비는 다르다. 준비만 bounded 대기하고 값 검증은 유지한다.
	await expect(page.getByRole('region', { name: '날짜별 현황 표' })).toBeVisible({
		timeout: 15_000
	});
	const rows = page.getByRole('region', { name: '날짜별 현황 표' }).getByRole('row');
	await expect(rows.nth(1)).toContainText('2026-09-09');
	await expect(rows.nth(2)).toContainText('2026-09-10');
	await expect(page.getByText('48시간 0분 0초').first()).toBeVisible();
	await page.getByRole('link', { name: '2026-09-10', exact: true }).click();
	const grid = page.getByRole('group', { name: '하루 48개 시간 칸' });
	await expect(grid.getByRole('button')).toHaveCount(48);
	await expect(grid.getByRole('button').first()).toContainText('00:00–00:30');
	await expect(page.getByText('48개의 실행을 뜻하지 않습니다.', { exact: false })).toBeVisible();
	const group = page.getByRole('article', { name: '공사 · 등록일 조회 근거' });
	await expect(group.getByText('검증 완료', { exact: true })).toBeVisible();
	await expect(group.getByText('실행 실패', { exact: true })).toBeVisible();
	await group.getByText('실행 #42 · 1페이지 · 원문 0행', { exact: true }).click();
	await expect(group.getByText('GET_BID_PBLANC_LIST_INFO_CNSTWK / REGISTERED_AT')).toBeVisible();
	await expect(
		page.getByText('확인된 집계 없음 — 0건, 미공개 또는 해당 없음으로 판단하지 않습니다.')
	).toBeVisible();
	await expect(page.locator('a[href*="collection-runs/"]')).toHaveCount(0);
});

test('supports keyboard slot selection and a narrow viewport without page overflow', async ({
	page
}) => {
	await mockCoverage(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION');
	const grid = page.getByRole('group', { name: '하루 48개 시간 칸' });
	await expect(grid.getByRole('button')).toHaveCount(48);
	const mobileButtons = await grid.getByRole('button').evaluateAll((buttons) =>
		buttons.map((button) => {
			const bounds = button.getBoundingClientRect();
			return { top: bounds.top, width: bounds.width, height: bounds.height };
		})
	);
	expect(new Set(mobileButtons.map((button) => button.top)).size).toBe(8);
	expect(mobileButtons.every((button) => button.width >= 44 && button.height >= 44)).toBe(true);
	await expect(grid.getByRole('button').first()).toHaveAccessibleName(
		'00:00–00:30 KST · 일부 검증 완료'
	);
	await grid.getByRole('button').first().focus();
	await page.keyboard.press('ArrowDown');
	await expect(grid.getByRole('button').nth(6)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(grid.getByRole('button').first()).toBeFocused();
	await page.keyboard.press('End');
	await expect(grid.getByRole('button').last()).toBeFocused();
	await expect(grid.getByRole('button').last()).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('heading', { name: '23:30–다음 날 00:00 KST' })).toBeVisible();
	await page.keyboard.press('Home');
	await expect(grid.getByRole('button').first()).toBeFocused();
	const overflows = await page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth
	);
	expect(overflows).toBe(false);
	await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
	await page.screenshot({ path: '.svelte-kit/mat226-browser/day-mobile.png', fullPage: true });
	await page.setViewportSize({ width: 320, height: 844 });
	const narrowButtons = await grid.getByRole('button').evaluateAll((buttons) =>
		buttons.map((button) => {
			const bounds = button.getBoundingClientRect();
			return { top: bounds.top, width: bounds.width, height: bounds.height };
		})
	);
	expect(new Set(narrowButtons.map((button) => button.top)).size).toBe(12);
	expect(narrowButtons.every((button) => button.width >= 44 && button.height >= 44)).toBe(true);
	expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(
		false
	);
});

test('unknown operation stays neutral even with VERIFIED and preserves group evidence', async ({
	page
}) => {
	await mockCoverage(page, true);
	await page.goto('/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION');
	await expect(
		page.getByRole('group', { name: '하루 48개 시간 칸' }).getByRole('button').first()
	).toHaveAttribute('data-tone', 'neutral');
	await expect(page.getByText('조회 종류 미확인').first()).toBeVisible();
	await expect(page.getByRole('link', { name: '선택한 30분 범위로 요청 작성' })).toHaveCount(0);
	await expect(
		page
			.getByRole('article', { name: '공사 · 등록일 조회 근거' })
			.getByText('실행 #42 · 1페이지 · 원문 0행')
	).toBeVisible();
});

for (const width of [390, 320]) {
	test(`shows qualified verified coverage and unknown scope without whole-slot green at ${width}px`, async ({
		page
	}) => {
		let unknownScope = false;
		await page.route('**/api/v1/admin/nara/collection-coverage/days/**', async (route) => {
			const data = dayData('2026-09-10', 'CONSTRUCTION');
			const slot = data.slots.at(-1)!;
			const start = Date.parse(slot.windowStart);
			const at = (minutes: number) => new Date(start + minutes * 60_000).toISOString();
			data.asOf = at(25);
			slot.listCoverage.coverageStatus = 'VERIFIED';
			slot.listCoverage.scopeStatus = unknownScope ? 'FUTURE_SCOPE' : 'PARTIAL';
			slot.listCoverage.hasFuturePeriod = !unknownScope;
			slot.listCoverage.hasGracePeriod = !unknownScope;
			data.evidence = slot.listCoverage.groups.map((_, index) => ({
				...data.evidence[0],
				...groups('CONSTRUCTION')[index],
				evidenceId: `proof-${index}`,
				windowStart: at(5),
				windowEndExclusive: at(20),
				verifiedAt: at(20)
			}));
			slot.listCoverage.groups.forEach((group, index) => {
				const eligible = { start: at(5), endExclusive: at(20) };
				group.coverageStatus = 'VERIFIED';
				group.managedIntervals = [{ start: at(5), endExclusive: at(unknownScope ? 20 : 30) }];
				group.eligibleIntervals = [eligible];
				group.graceIntervals = unknownScope ? [] : [{ start: at(20), endExclusive: at(25) }];
				group.futureIntervals = unknownScope ? [] : [{ start: at(25), endExclusive: at(30) }];
				group.coveredIntervals = [{ ...eligible, evidenceIds: [`proof-${index}`] }];
				group.missingIntervals = [];
				group.lastSuccess = {
					evidenceId: `proof-${index}`,
					verifiedAt: data.evidence[index].verifiedAt
				};
			});
			await route.fulfill({ json: { isSuccess: true, data } });
		});
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION');
		const first = page
			.getByRole('group', { name: '하루 48개 시간 칸' })
			.getByRole('button')
			.first();
		await expect(first).toHaveAccessibleName(
			'00:00–00:30 KST · 확인 대상분 완료 · 미래 포함 · 유예 포함 · 일부 관리'
		);
		await expect(first).toHaveAttribute('data-tone', 'info');
		await expect(
			page
				.locator('#coverage-selected-slot .badges')
				.getByText('확인 대상분 완료 · 미래 포함 · 유예 포함 · 일부 관리')
		).toHaveAttribute('data-tone', 'info');
		await expect(first.getByText('대상 완료', { exact: true })).toBeVisible();
		await expect(first.getByText('미래 · 유예 · 일부 관리', { exact: true })).toBeVisible();
		await page.screenshot({
			path: `.svelte-kit/mat226-browser/step4-conditional-links-${width}.png`,
			fullPage: true
		});
		const bounds = await first.boundingBox();
		expect(bounds!.width).toBeGreaterThanOrEqual(44);
		expect(bounds!.height).toBeGreaterThanOrEqual(44);
		expect(await first.evaluate((button) => button.scrollWidth > button.clientWidth)).toBe(false);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
		).toBe(false);
		await first.focus();
		await page.keyboard.press('ArrowRight');
		await expect(
			page.getByRole('group', { name: '하루 48개 시간 칸' }).getByRole('button').nth(1)
		).toBeFocused();
		await page.screenshot({
			path: `.svelte-kit/mat226-browser/conditional-${width}.png`,
			fullPage: true
		});
		unknownScope = true;
		await page.reload();
		await expect(first).toHaveAccessibleName(
			'00:00–00:30 KST · 확인 대상분 완료 · 관리 범위 미확인'
		);
		await expect(first).toHaveAttribute('data-tone', 'neutral');
		await expect(
			page
				.locator('#coverage-selected-slot .badges')
				.getByText('확인 대상분 완료 · 관리 범위 미확인')
		).toHaveAttribute('data-tone', 'neutral');
		await expect(first.getByText('관리 미확인', { exact: true })).toBeVisible();
	});
}

test('unknown future and grace values are contract errors rather than assumed complete', async ({
	page
}) => {
	await page.route('**/api/v1/admin/nara/collection-coverage/days/**', async (route) => {
		const data = dayData('2026-09-10', 'CONSTRUCTION');
		const coverage = data.slots.at(-1)!.listCoverage;
		Object.assign(coverage, {
			coverageStatus: 'VERIFIED',
			scopeStatus: 'FUTURE_SCOPE',
			hasFuturePeriod: null,
			hasGracePeriod: null
		});
		await route.fulfill({ json: { isSuccess: true, data } });
	});
	await page.goto('/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION');
	await expect(
		page.getByRole('heading', { name: '응답 형식을 확인할 수 없습니다.' })
	).toBeVisible();
	await expect(page.getByRole('group', { name: '하루 48개 시간 칸' })).toHaveCount(0);
});

for (const [status, title] of [
	[401, '로그인이 필요합니다.'],
	[403, '접근 권한이 없습니다.'],
	[404, '조회 경로를 사용할 수 없습니다.'],
	[429, '조회가 잠시 제한되었습니다.'],
	[503, '서버에서 현황을 불러오지 못했습니다.']
] as const) {
	test(`shows HTTP ${status} without sample coverage`, async ({ page }) => {
		await page.route('**/api/v1/admin/nara/collection-coverage**', (route) =>
			route.fulfill({ status, json: { isSuccess: false, traceId: 'trace-coverage' } })
		);
		await page.goto('/collection-coverage?startDate=2026-09-10&endDate=2026-09-10');
		await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
		await expect(page.getByRole('table')).toHaveCount(0);
		await expect(page.getByRole('link', { name: '이 조회 범위로 요청 작성' })).toHaveCount(0);
	});
}

test('keeps partially supplied URL invalid and makes no API call', async ({ page }) => {
	let requests = 0;
	await page.route('**/api/v1/admin/nara/collection-coverage**', (route) => {
		requests++;
		return route.abort();
	});
	await page.goto('/collection-coverage?businessType=GOODS');
	await expect(page.getByRole('heading', { name: '조회 조건을 확인해주세요.' })).toBeVisible();
	expect(requests).toBe(0);
});

test('canonicalizes an untouched visit using the KST month in a non-KST browser', async ({
	page
}) => {
	await page.clock.setFixedTime(new Date('2026-08-31T15:00:00Z'));
	await mockCoverage(page);
	await page.goto('/collection-coverage');
	await expect(page).toHaveURL(/startDate=2026-09-01&endDate=2026-09-30$/);
	await expect(page.getByRole('link', { name: '2026-09-30', exact: true })).toBeVisible();
});

test('a late day response cannot replace a newer range navigation', async ({ page }) => {
	const pageErrors: string[] = [];
	page.on('pageerror', (error) => pageErrors.push(error.message));
	await mockCoverage(page);
	await page.goto('/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION');
	let pending: Route | undefined;
	await page.route('**/api/v1/admin/nara/collection-coverage/days/**', async (route) => {
		if (new URL(route.request().url()).searchParams.get('businessType') === 'GOODS')
			pending = route;
		else await route.fallback();
	});
	await page.getByRole('combobox', { name: '업무', exact: true }).selectOption('GOODS');
	await expect.poll(() => pending !== undefined).toBe(true);
	await expect(page.getByRole('heading', { name: '현황을 불러오는 중입니다.' })).toBeVisible();
	await expect(page.getByRole('link', { name: '선택한 30분 범위로 요청 작성' })).toHaveCount(0);
	await page.getByRole('link', { name: '← 날짜별 현황' }).click();
	await expect(page.getByRole('heading', { name: '수집 범위 현황', exact: true })).toBeVisible();
	const lateResponse = page.waitForResponse((response) =>
		response.url().includes('/days/2026-09-10?businessType=GOODS')
	);
	await pending!.fulfill({ json: { isSuccess: true, data: dayData('2026-09-10', 'GOODS') } });
	await (await lateResponse).finished();
	await expect(page.getByRole('table')).toBeVisible();
	await expect(page.getByRole('group', { name: '하루 48개 시간 칸' })).toHaveCount(0);
	expect(pageErrors).toEqual([]);
});

test('request entry uses the successful range rather than unsent filter edits and performs no POST', async ({
	page
}) => {
	let posts = 0;
	page.on('request', (request) => {
		if (request.url().includes('/api/') && request.method() === 'POST') posts++;
	});
	await mockCoverage(page);
	await page.goto(
		'/collection-coverage?startDate=2026-09-09&endDate=2026-09-10&businessType=GOODS'
	);
	await page.getByLabel('시작 날짜 (KST)').fill('2026-08-01');
	await page.getByRole('link', { name: '이 조회 범위로 요청 작성' }).click();
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-09T00:00');
	await expect(page.getByLabel('종료 시각 (제외, KST)')).toHaveValue('2026-09-11T00:00');
	await expect(page.getByLabel('물품 · 등록일 조회', { exact: true })).toBeChecked();
	await expect(page.getByLabel('물품 · 변경일 조회', { exact: true })).toBeChecked();
	await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2);
	expect(new URL(page.url()).searchParams.has('recoveryKey')).toBe(false);
	expect(posts).toBe(0);
});

test('single-group entry uses the selected last slot and exact changed query group', async ({
	page
}) => {
	await mockCoverage(page);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/collection-coverage/days/2026-09-10?businessType=CONSTRUCTION');
	await page.getByRole('group', { name: '하루 48개 시간 칸' }).getByRole('button').last().click();
	const link = page.getByRole('link', { name: '공사 · 변경일 조회만 요청 작성', exact: true });
	expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	await link.click();
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-10T23:30');
	await expect(page.getByLabel('종료 시각 (제외, KST)')).toHaveValue('2026-09-11T00:00');
	await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
	await expect(page.getByLabel('공사 · 변경일 조회', { exact: true })).toBeChecked();
});

test('93-day and future range entries keep original boundaries for explicit editing', async ({
	page
}) => {
	await page.clock.setFixedTime(new Date('2026-09-10T01:00:00Z'));
	await mockCoverage(page);
	await page.goto('/collection-coverage?startDate=2026-06-01&endDate=2026-09-01');
	await page.getByRole('link', { name: '이 조회 범위로 요청 작성' }).click();
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-06-01T00:00');
	await expect(page.getByLabel('종료 시각 (제외, KST)')).toHaveValue('2026-09-02T00:00');
	await expect(page.getByRole('alert')).toContainText('31일');
	await expect(page.getByRole('button', { name: '미리보기 확인', exact: true })).toBeDisabled();
	await page.goto('/collection-coverage?startDate=2026-09-12&endDate=2026-09-12');
	await page.getByRole('link', { name: '이 조회 범위로 요청 작성' }).click();
	await expect(page.getByLabel('종료 시각 (제외, KST)')).toHaveValue('2026-09-13T00:00');
	await expect(page.getByRole('alert')).toContainText('미래');
});

test('unrepresentable final supported date shows a disabled action without render failure', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await mockCoverage(page);
	await page.goto('/collection-coverage?startDate=9998-12-31&endDate=9998-12-31');
	await expect(page.getByRole('button', { name: '이 조회 범위로 요청 작성' })).toBeDisabled();
	await expect(
		page.getByText('이 조회 범위를 요청 입력으로 표현할 수 없습니다.', { exact: false })
	).toBeVisible();
	expect(errors).toEqual([]);
});

for (const permissions of [['COLLECTION_RUN_READ'], ['MANUAL_COLLECTION_OPERATE'], []]) {
	test(`separates read menu and request entry permissions ${permissions.join(',') || 'none'}`, async ({
		page
	}) => {
		await sessionFixture(page, permissions);
		await mockCoverage(page);
		await page.goto('/collection-coverage?startDate=2026-09-09&endDate=2026-09-10');
		await expect(page.getByText('검증 관리자', { exact: true })).toBeVisible();
		await expect(
			page
				.getByRole('navigation', { name: '관리자 메뉴' })
				.getByRole('link', { name: '수집 범위 현황', exact: true })
		).toHaveCount(permissions.includes('COLLECTION_RUN_READ') ? 1 : 0);
		await expect(page.getByRole('link', { name: '이 조회 범위로 요청 작성' })).toHaveCount(
			permissions.includes('MANUAL_COLLECTION_OPERATE') ? 1 : 0
		);
		await page.goto('/collection-runs');
		await expect(page.getByRole('link', { name: '수집 범위 현황 보기', exact: true })).toHaveCount(
			permissions.includes('COLLECTION_RUN_READ') ? 1 : 0
		);
		if (permissions.includes('COLLECTION_RUN_READ')) {
			await page.getByRole('link', { name: '수집 범위 현황 보기', exact: true }).click();
			await expect(
				page.getByRole('heading', { name: '수집 범위 현황', exact: true })
			).toBeVisible();
		}
	});
}
