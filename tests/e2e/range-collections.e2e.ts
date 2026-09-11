import { expect, test, type Page, type Route } from '@playwright/test';

const sessionPath = '/api/v1/admin/auth/session';
function sessionData(permissions: string[]) {
	return {
		user: { id: 'range-test', name: '검증 관리자', email: 'range@example.invalid' },
		roles: ['ADMIN'],
		permissions,
		csrfToken: 'fixture-csrf',
		expiresAt: null
	};
}
/** 실제 공개 탐색 API로 session fixture를 다시 읽고 컴포넌트의 권한 변경 반영을 검증한다. */
async function refreshSession(page: Page) {
	await page.evaluate(async () => {
		const path = '/node_modules/@sveltejs/kit/src/runtime/app/navigation.js';
		const navigation = await import(path);
		await navigation.invalidateAll();
	});
}

const endpoint = '/api/v1/admin/nara/range-collection-requests';
const previewEndpoint = '/api/v1/admin/nara/range-collection-previews';
const key = '12345678-1234-1234-1234-123456789abc';
const at = (minute: number) =>
	new Date(Date.parse('2026-09-09T15:00:00Z') + minute * 60000).toISOString();
const group = { sourceOperation: 'GET_BID_PBLANC_LIST_INFO_CNSTWK', queryType: 'REGISTERED_AT' };
const selection = { windowStart: at(0), windowEndExclusive: at(30), expectedGroups: [group] };
const interval = (from: number, to: number, kind: string, extra = {}) => ({
	group,
	start: at(from),
	endExclusive: at(to),
	kind,
	reason: null,
	failureCount: null,
	nextEligibleAt: null,
	targetId: null,
	reservationStatus: null,
	...extra
});
function plan(mode = 'MISSING_ONLY', noAction = false) {
	return {
		previewedAt: '2026-09-10T01:00:00.123456789Z',
		expiresAt: '2026-09-10T01:02:00.123456789Z',
		stateFingerprint: 'a'.repeat(64),
		normalizedSelection: selection,
		mode,
		pageSize: 1000,
		summary: {
			selectedGroupDurationSeconds: 1800,
			acceptedGroupDurationSeconds: noAction ? 0 : 600,
			excludedGroupDurationSeconds: noAction ? 1800 : 600,
			conflictingGroupDurationSeconds: noAction ? 0 : 600,
			selectedIntervalCount: 1,
			acceptedIntervalCount: noAction ? 0 : 1,
			excludedIntervalCount: 1,
			conflictingIntervalCount: noAction ? 0 : 1,
			targetCount: noAction ? 0 : 1,
			selectionFullyScheduled: false
		},
		selectedIntervals: [interval(0, 30, 'SELECTED')],
		acceptedIntervals: noAction ? [] : [interval(0, 10, 'ACCEPTED')],
		excludedIntervals: [
			interval(noAction ? 0 : 10, noAction ? 30 : 20, 'EXCLUDED', { reason: 'ALREADY_VERIFIED' })
		],
		conflictingIntervals: noAction
			? []
			: [
					interval(20, 30, 'CONFLICTING', {
						reason: 'RESERVED',
						targetId: '9223372036854775807',
						reservationStatus: 'HELD'
					})
				],
		executableTargets: noAction
			? []
			: [{ windowStart: at(0), windowEndExclusive: at(10), expectedGroups: [group] }],
		forceConfirmationRequired: mode === 'FORCE',
		noAction,
		operation: 'BID_NOTICE_LIST',
		timeZone: 'Asia/Seoul',
		pollAfterSeconds: null
	};
}
function receipt(body: Record<string, unknown>, noAction = false) {
	return {
		requestId: '9007199254740993',
		requestKey: body.requestKey,
		normalizedSelection: body.selection ?? selection,
		mode: body.mode ?? 'MISSING_ONLY',
		pageSize: body.pageSize ?? 1000,
		reason: body.reason ?? '수동 확인',
		forceConfirmed: body.forceConfirmed ?? false,
		acceptedAt: '2026-09-10T01:00:01.123456789Z',
		actor: 'fixture-service',
		status: noAction ? 'NO_ACTION' : 'ACCEPTED',
		terminal: noAction,
		activeTargetCount: noAction ? 0 : 1,
		summary: plan('MISSING_ONLY', noAction).summary,
		operation: 'BID_NOTICE_LIST',
		timeZone: 'Asia/Seoul',
		pollAfterSeconds: noAction ? null : 5
	};
}
const ok = (route: Route, data: unknown, status = 200) =>
	route.fulfill({ status, json: { isSuccess: true, data } });
const fail = (route: Route, status: number, code?: string) =>
	route.fulfill({ status, json: { isSuccess: false, code, message: 'fixture failure' } });
function pageOf<T>(items: T[], page = 0, size = 20) {
	return {
		page,
		size,
		totalElements: items.length,
		totalPages: Math.ceil(items.length / size),
		items: items.slice(page * size, (page + 1) * size)
	};
}
function detail(
	body: Record<string, unknown> = { requestKey: key },
	params = new URLSearchParams()
) {
	const p = plan();
	return {
		request: receipt(body),
		targets: pageOf(
			[
				{
					targetId: '9223372036854775806',
					...p.executableTargets[0],
					status: 'QUEUED',
					queueDeadlineAt: '2026-09-10T01:30:00Z',
					terminal: false,
					attemptId: null,
					runId: null
				}
			],
			Number(params.get('targetPage') ?? 0),
			Number(params.get('targetSize') ?? 20)
		),
		intervals: pageOf(
			[
				...p.selectedIntervals,
				...p.acceptedIntervals,
				...p.excludedIntervals,
				...p.conflictingIntervals
			],
			Number(params.get('intervalPage') ?? 0),
			Number(params.get('intervalSize') ?? 20)
		)
	};
}
/** 목록 GET과 접수 POST를 분리하여 복구 조회 횟수에 목록을 섞지 않는다. */
async function listGet(route: Route): Promise<boolean> {
	if (route.request().method() !== 'GET') return false;
	const params = new URL(route.request().url()).searchParams;
	await ok(route, pageOf([], Number(params.get('page') ?? 0), Number(params.get('size') ?? 20)));
	return true;
}
async function navigateEntry(page: Page, href: string) {
	await page.evaluate((url) => {
		document.querySelector('#fixture-entry')?.remove();
		const link = document.createElement('a');
		link.id = 'fixture-entry';
		link.href = url;
		link.textContent = 'fixture entry navigation';
		document.body.append(link);
	}, href);
	await page.locator('#fixture-entry').click();
}
const entryUrl = (
	from = at(0),
	to = at(30),
	groups = `${group.sourceOperation}/${group.queryType}`
) => `/collection-coverage/requests?${new URLSearchParams({ from, to, groups })}`;
async function fill(page: Page, mode = 'MISSING_ONLY') {
	await page.getByLabel('시작 시각 (포함, KST)').fill('2026-09-10T00:00');
	await page.getByLabel('종료 시각 (제외, KST)').fill('2026-09-10T00:30');
	await page.getByLabel('공사 · 등록일 조회', { exact: true }).check();
	await page.getByLabel('수집 방식').selectOption(mode);
}
async function preview(page: Page, mode = 'MISSING_ONLY') {
	await fill(page, mode);
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	await expect(
		page.getByRole('heading', { name: '미리보기: 원선택과 실제 접수 구간' })
	).toBeVisible();
	await page.getByLabel('접수 사유 (1~500자)').fill('수동 확인');
}
async function send(page: Page) {
	await page.getByRole('button', { name: '접수 내용 확인', exact: true }).click();
	await page.getByRole('button', { name: '확인 후 접수', exact: true }).click();
}

test.beforeEach(async ({ page, context }) => {
	// 실제 Backend·나라장터 API는 모두 차단하고 각 테스트의 fixture 응답만 허용한다.
	await context.route(
		(url) => url.pathname.startsWith('/api/'),
		(route) => route.abort()
	);
	await page.clock.setFixedTime(new Date('2026-09-10T01:00:00.500Z'));
	await page.route(`**${sessionPath}`, (route) =>
		ok(route, sessionData(['COLLECTION_RUN_READ', 'MANUAL_COLLECTION_OPERATE']))
	);
	await page.route(
		(url) => url.pathname === endpoint,
		async (route) => {
			if (!(await listGet(route))) await route.fallback();
		}
	);
});

test('shows partial plan, confirms with focus trap, and treats 202 only as receipt', async ({
	page
}) => {
	const posts: Record<string, unknown>[] = [];
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		const body = route.request().postDataJSON();
		expect(route.request().headers()['x-csrf-token']).toBe('fixture-csrf');
		expect(route.request().headers()['x-internal-api-token']).toBeUndefined();
		posts.push(body);
		await ok(route, receipt(body), 202);
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await expect(page.getByText('선택 일부만 접수 가능합니다.', { exact: false })).toBeVisible();
	await expect(page.getByText('시간은 선택 그룹별 합산입니다.', { exact: false })).toBeVisible();
	await page.getByText('경합 구간 1개 보기', { exact: true }).click();
	await expect(page.getByText('경합 대상 ID: 9223372036854775807')).toBeVisible();
	const trigger = page.getByRole('button', { name: '접수 내용 확인', exact: true });
	await trigger.click();
	const dialog = page.getByRole('dialog');
	const confirm = dialog.getByRole('button', { name: '확인 후 접수' });
	const close = dialog.getByRole('button', { name: '닫기' });
	await expect(confirm).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(close).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(confirm).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).not.toBeVisible();
	await expect(trigger).toBeFocused();
	await trigger.click();
	await confirm.click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	await expect(page.getByText('접수됨', { exact: true })).toBeVisible();
	await expect(page.getByText('요청 ID: 9007199254740993')).toBeVisible();
	await expect(page).not.toHaveURL(/recoveryKey=/);
	await page.route(`**${endpoint}/9007199254740993?*`, (route) =>
		ok(route, detail(posts[0], new URL(route.request().url()).searchParams))
	);
	await page.getByRole('link', { name: '요청 상세 보기', exact: true }).click();
	await expect(page).toHaveURL(/requests\/9007199254740993$/);
	await expect(page.getByRole('heading', { name: '실제 접수 대상', exact: true })).toBeVisible();
	await expect(page.getByText('연결된 실행 없음')).toBeVisible();
	expect(posts).toHaveLength(1);
	expect(posts[0].reason).toBe('수동 확인');
	expect(posts[0]).not.toHaveProperty('actor');
});

test('FORCE needs a separate confirmation and input change invalidates its preview', async ({
	page
}) => {
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan('FORCE')));
	await page.goto('/collection-coverage/requests');
	await preview(page, 'FORCE');
	const trigger = page.getByRole('button', { name: '접수 내용 확인', exact: true });
	await expect(trigger).toBeDisabled();
	await page
		.getByLabel('선택한 범위를 다시 확인하며, 추가 요청 비용과 제외·경합 구간을 확인했습니다.')
		.check();
	await expect(trigger).toBeEnabled();
	await page.getByLabel('원천 페이지 크기').fill('500');
	await expect(
		page.getByRole('heading', { name: '미리보기: 원선택과 실제 접수 구간' })
	).toHaveCount(0);
});

test('details require FORCE and stay in the confirmed receipt after reload', async ({ page }) => {
	const operations = [
		'BID_NOTICE_LIST',
		'LICENSE_LIMIT',
		'PARTICIPATION_REGION',
		'BASE_AMOUNT',
		'BID_RESULT'
	];
	let posted: Record<string, unknown> | null = null;
	let creates = 0;
	await page.route(`**${previewEndpoint}`, (route) => {
		const body = route.request().postDataJSON();
		expect(body.collectionProfile).toBe('LIST_WITH_DETAILS');
		expect(body.mode).toBe('FORCE');
		return ok(route, {
			...plan('FORCE'),
			collectionProfile: 'LIST_WITH_DETAILS',
			expectedOperations: operations
		});
	});
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		creates++;
		posted = route.request().postDataJSON();
		expect(posted).toMatchObject({
			collectionProfile: 'LIST_WITH_DETAILS',
			mode: 'FORCE',
			forceConfirmed: true
		});
		await ok(
			route,
			{
				...receipt(posted!),
				collectionProfile: 'LIST_WITH_DETAILS',
				expectedOperations: operations
			},
			202
		);
	});
	await page.route(`**${endpoint}/9007199254740993*`, (route) => {
		const result = detail(posted!);
		return ok(route, {
			...result,
			targets: {
				...result.targets,
				items: result.targets.items.map((target) => ({
					...target,
					status: 'RUNNING',
					attemptId: '3',
					runId: 42,
					operations: operations.map((operation, index) => ({
						operation,
						status:
							index === 0
								? 'COMPLETED'
								: index === 1
									? 'PARTIALLY_FAILED'
									: index === 2
										? 'FUTURE'
										: 'PENDING',
						sourcePayloadCount: index < 2 ? 1 : 0,
						pendingPayloadCount: 0,
						processedPayloadCount: index === 0 ? 1 : 0,
						partiallyProcessedPayloadCount: index === 1 ? 1 : 0,
						failedPayloadCount: 0,
						itemCount: index < 2 ? 28 : 0,
						failedItemCount: index === 1 ? 1 : 0
					}))
				}))
			},
			request: {
				...result.request,
				collectionProfile: 'LIST_WITH_DETAILS',
				expectedOperations: operations
			}
		});
	});
	await page.goto('/collection-coverage/requests');
	await fill(page);
	await page
		.getByRole('combobox', { name: '수집 범위', exact: true })
		.selectOption('LIST_WITH_DETAILS');
	await expect(page.getByRole('button', { name: '미리보기 확인', exact: true })).toBeDisabled();
	await page.getByLabel('수집 방식').selectOption('FORCE');
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	await expect(page.getByText('수집 범위: 목록과 상세 포함', { exact: true })).toBeVisible();
	await page.getByRole('combobox', { name: '수집 범위', exact: true }).selectOption('LIST_ONLY');
	await expect(
		page.getByRole('heading', { name: '미리보기: 원선택과 실제 접수 구간' })
	).toHaveCount(0);
	await page
		.getByRole('combobox', { name: '수집 범위', exact: true })
		.selectOption('LIST_WITH_DETAILS');
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	await page.getByLabel('접수 사유 (1~500자)').fill('상세 포함 확인');
	await expect(page.getByRole('button', { name: '접수 내용 확인', exact: true })).toBeDisabled();
	await page
		.getByLabel('선택한 범위를 다시 확인하며, 추가 요청 비용과 제외·경합 구간을 확인했습니다.')
		.check();
	await send(page);
	await page.getByRole('link', { name: '요청 상세 보기', exact: true }).click();
	await expect(page).toHaveURL(/requests\/9007199254740993$/);
	await expect(page.getByRole('heading', { name: '실제 접수 대상', exact: true })).toBeVisible();
	// SPA의 30초 조회 계약 안에서 실제 응답을 먼저 확인한 뒤 기존 화면 표시 기대를 적용한다.
	const reloadStarted = Date.now();
	const reloadedDetail = page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === `${endpoint}/9007199254740993` &&
			response.request().method() === 'GET',
		{ timeout: 30_000 }
	);
	await page.reload();
	const response = await reloadedDetail;
	expect(response.status()).toBe(200);
	const reloaded = await response.json();
	expect(reloaded.isSuccess).toBe(true);
	expect(reloaded.data.request.collectionProfile).toBe('LIST_WITH_DETAILS');
	expect(reloaded.data.request.expectedOperations).toEqual(operations);
	console.log(
		`FIXTURE_DETAILS_RELOAD responseMs=${Date.now() - reloadStarted} status=${response.status()}`
	);
	await expect(page.getByText('목록과 상세 포함', { exact: true })).toBeVisible();
	await expect(
		page.getByText('공고 목록 / 면허 / 참가 지역 / 기초금액·A값 / 개찰·낙찰', { exact: true })
	).toBeVisible();
	await expect(page.getByText('수집 성공 (SUCCEEDED)', { exact: true })).toHaveCount(0);
	await expect(
		page.getByRole('heading', { name: '최근 시도의 단계별 처리', exact: true })
	).toBeVisible();
	await expect(page.getByText('일부 실패', { exact: true })).toBeVisible();
	await expect(page.getByText('미지원 단계 상태 (FUTURE)', { exact: true })).toBeVisible();
	await expect(page.getByText('원문 행 28개 · 실패 행 1개', { exact: true })).toBeVisible();
	expect(creates).toBe(1);
});

test('lost response preserves key, blocks new submissions, and explicit retry sends identical body', async ({
	page
}) => {
	const posts: Record<string, unknown>[] = [];
	let reads = 0;
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		const body = route.request().postDataJSON();
		posts.push(body);
		if (posts.length === 1) await fail(route, 408);
		else await ok(route, receipt(body), 202);
	});
	await page.route(`**${endpoint}/by-key/*`, async (route) => {
		reads++;
		await fail(route, 404, 'NRC009');
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await send(page);
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	await expect(page).toHaveURL(/recoveryKey=[0-9a-f-]{36}/);
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toBeDisabled();
	await expect(page.getByRole('button', { name: '새 요청 작성' })).toHaveCount(0);
	await page.getByRole('link', { name: '수집 실행', exact: true }).click();
	await expect(
		page.getByText('원래 요청을 확인하기 전에는 다른 화면으로 이동할 수 없습니다.', {
			exact: false
		})
	).toBeVisible();
	await expect(page).toHaveURL(/\/collection-coverage\/requests\?.*recoveryKey=/);
	expect(posts).toHaveLength(1);
	expect(reads).toBe(0);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('alert').filter({ hasText: '미커밋' })).toBeVisible();
	expect(reads).toBe(1);
	expect(posts).toHaveLength(1);
	await page.getByRole('button', { name: '같은 요청 다시 전송' }).click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	expect(posts).toHaveLength(2);
	expect(posts[1]).toEqual(posts[0]);
	const storage = await page.evaluate(() => ({
		local: { ...localStorage },
		session: { ...sessionStorage }
	}));
	expect(JSON.stringify(storage)).not.toContain('수동 확인');
	expect(JSON.stringify(storage)).not.toContain('stateFingerprint');
});

test('UUID-only reload is GET-only and recovery 404 never starts a new POST', async ({ page }) => {
	let reads = 0;
	let posts = 0;
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		return fail(route, 503);
	});
	await page.route(`**${endpoint}/by-key/*`, async (route) => {
		reads++;
		if (reads === 1) await fail(route, 404, 'NRC009');
		else await ok(route, receipt({ requestKey: key }));
	});
	await page.goto(`/collection-coverage/requests?recoveryKey=${key}`);
	await expect(
		page.getByText('요청 조회만 가능하며 다시 전송하지 않습니다.', { exact: false })
	).toBeVisible();
	await expect(page.getByRole('button', { name: '같은 요청 다시 전송' })).toHaveCount(0);
	expect(reads).toBe(0);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('alert')).toContainText('미커밋');
	await page.reload();
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	expect(reads).toBe(1);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	expect(posts).toBe(0);
	expect(reads).toBe(2);
});

test('pending preview cancellation ignores late response and pending POST rejects double click', async ({
	page
}) => {
	let finishPreview: (() => Promise<void>) | null = null;
	let finishPost: (() => Promise<void>) | null = null;
	let posts = 0;
	await page.route(`**${previewEndpoint}`, async (route) => {
		finishPreview = () => ok(route, plan());
	});
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		finishPost = () => ok(route, receipt(route.request().postDataJSON()), 202);
	});
	await page.goto('/collection-coverage/requests');
	await fill(page);
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	await expect.poll(() => finishPreview !== null).toBe(true);
	await page.getByRole('button', { name: '미리보기 취소' }).click();
	await finishPreview!();
	await expect(
		page.getByRole('heading', { name: '미리보기: 원선택과 실제 접수 구간' })
	).toHaveCount(0);
	await page.unroute(`**${previewEndpoint}`);
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	await page.getByLabel('접수 사유 (1~500자)').fill('수동 확인');
	await send(page);
	await expect.poll(() => finishPost !== null).toBe(true);
	await expect(page.getByRole('button', { name: '요청 중…', exact: true })).toBeDisabled();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('dialog')).toBeFocused();
	expect(posts).toBe(1);
	await finishPost!();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
});

test('30-second response wait returns to manual recovery without cancelling the server or accepting late results', async ({
	page
}) => {
	await page.clock.install({ time: new Date('2026-09-10T01:00:00.500Z') });
	let latePost: (() => Promise<void>) | null = null;
	let posts = 0;
	let reads = 0;
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		latePost = () =>
			ok(route, { ...receipt(route.request().postDataJSON()), requestId: '999' }, 202);
	});
	await page.route(`**${endpoint}/by-key/*`, (route) => {
		reads++;
		return ok(route, receipt({ requestKey: route.request().url().split('/').at(-1) }));
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await send(page);
	await expect.poll(() => latePost !== null).toBe(true);
	await page.clock.runFor(30_000);
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	await expect(page.getByText('서버 처리를 취소한 것이 아닙니다.', { exact: false })).toBeVisible();
	await expect(page).toHaveURL(/recoveryKey=/);
	expect(posts).toBe(1);
	expect(reads).toBe(0);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByText('요청 ID: 9007199254740993')).toBeVisible();
	await latePost!();
	await page.clock.runFor(1);
	await expect(page.getByText('요청 ID: 9007199254740993')).toBeVisible();
	await expect(page.getByText('요청 ID: 999', { exact: true })).toHaveCount(0);
	expect(posts).toBe(1);
	expect(reads).toBe(1);
});

test('unknown operation and server expiry never enable confirmation', async ({ page }) => {
	await page.route(`**${previewEndpoint}`, (route) =>
		ok(route, { ...plan(), operation: 'FUTURE_OPERATION' })
	);
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await expect(page.getByRole('alert')).toContainText('미지원 판정');
	await expect(page.getByRole('button', { name: '접수 내용 확인', exact: true })).toBeDisabled();
	await page.unroute(`**${previewEndpoint}`);
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	await page.getByLabel('접수 사유 (1~500자)').fill('수동 확인');
	await expect(page.getByRole('button', { name: '접수 내용 확인', exact: true })).toBeEnabled();
	await page.clock.setFixedTime(new Date('2026-09-10T01:02:01Z'));
	await expect(page.getByRole('button', { name: '접수 내용 확인', exact: true })).toBeDisabled();
});

test('NO_ACTION has no execution targets and is displayed separately from completion', async ({
	page
}) => {
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan('MISSING_ONLY', true)));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		await ok(route, receipt(route.request().postDataJSON(), true), 202);
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await send(page);
	await expect(page.getByText('실행 불필요', { exact: true })).toBeVisible();
	await expect(page.getByText('0개', { exact: true })).toBeVisible();
	await expect(page.locator('[data-tone="success"]')).toHaveCount(0);
});

test('recovery 401 offers the existing login in a new tab while preserving key and GET-only recovery', async ({
	page,
	context
}) => {
	let reads = 0;
	let posts = 0;
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		return fail(route, 503);
	});
	await page.route(`**${endpoint}/by-key/*`, (route) => {
		reads++;
		return reads === 1 ? fail(route, 401) : ok(route, receipt({ requestKey: key }));
	});
	await page.goto(`/collection-coverage/requests?recoveryKey=${key}`);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('alert')).toContainText('현재 복구 탭과 주소');
	const popupPromise = context.waitForEvent('page');
	await page.getByRole('link', { name: '새 탭에서 로그인' }).click();
	const popup = await popupPromise;
	await expect(popup).toHaveURL(/\/login$/);
	await expect(popup.getByRole('heading', { name: '관리자 로그인' })).toBeVisible();
	await expect(page).toHaveURL(new RegExp(`recoveryKey=${key}`));
	expect(posts).toBe(0);
	expect(reads).toBe(1);
	await popup.close();
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	expect(reads).toBe(2);
	expect(posts).toBe(0);
});

for (const [status, code, message] of [
	[401, undefined, '로그인이 필요'],
	[403, undefined, '권한이 없습니다'],
	[409, 'NRC003', '비활성화'],
	[409, 'NRC005', '근거 또는 예약 상태'],
	[429, 'NRC008', '요청이 너무 많습니다']
] as const) {
	test(`shows actual preview error ${status}/${code ?? 'HTTP'} without fallback`, async ({
		page
	}) => {
		await page.route(`**${previewEndpoint}`, (route) => fail(route, status, code));
		await page.goto('/collection-coverage/requests');
		await fill(page);
		await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
		await expect(page.getByRole('alert')).toContainText(message);
		await expect(
			page.getByRole('heading', { name: '미리보기: 원선택과 실제 접수 구간' })
		).toHaveCount(0);
	});
}

test('mobile form and confirmation preserve 44px controls and fit the viewport', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await page.screenshot({ path: '.svelte-kit/mat226-range-browser/form-390.png', fullPage: true });
	expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
	await page.getByLabel('접수 사유 (1~500자)').fill('확인'.repeat(250));
	await page.getByRole('button', { name: '접수 내용 확인', exact: true }).click();
	const buttons = await page
		.getByRole('dialog')
		.getByRole('button')
		.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
	expect(buttons.every((height) => height >= 44)).toBe(true);
	await page.screenshot({
		path: '.svelte-kit/mat226-range-browser/confirm-390.png',
		fullPage: true
	});
	await page.keyboard.press('Escape');
	await page.setViewportSize({ width: 320, height: 844 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('entry only prefills original KST input and does not silently trim overlong or future ranges', async ({
	page
}) => {
	let previews = 0;
	let posts = 0;
	await page.route(`**${previewEndpoint}`, (route) => {
		previews++;
		return fail(route, 503);
	});
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		await fail(route, 503);
	});
	await page.goto(entryUrl());
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-10T00:00');
	await expect(page.getByLabel('공사 · 등록일 조회', { exact: true })).toBeChecked();
	await expect(page).not.toHaveURL(/recoveryKey=/);
	await navigateEntry(page, entryUrl('2026-06-09T15:00:00Z', at(30)));
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-06-10T00:00');
	await expect(page.getByRole('alert')).toContainText('31일');
	await expect(page.getByRole('button', { name: '미리보기 확인', exact: true })).toBeDisabled();
	await navigateEntry(page, entryUrl(at(0), '2026-09-10T15:00:00Z'));
	await expect(page.getByLabel('종료 시각 (제외, KST)')).toHaveValue('2026-09-11T00:00');
	await expect(page.getByRole('alert')).toContainText('미래');
	expect(previews).toBe(0);
	expect(posts).toBe(0);
});

test('same normalized entry and paging preserve edits while an explicit different entry resets', async ({
	page
}) => {
	const first = `${group.sourceOperation}/REGISTERED_AT`;
	const second = `${group.sourceOperation}/CHANGED_AT`;
	await page.goto(entryUrl(at(0), at(30), `${first},${second}`));
	await page.getByLabel('시작 시각 (포함, KST)').fill('2026-09-10T00:05');
	await navigateEntry(page, entryUrl(at(0), at(30), `${second},${first}`) + '&page=1&size=1');
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-10T00:05');
	await page.getByRole('button', { name: '요청 목록 새로고침' }).click();
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-10T00:05');
	await navigateEntry(page, entryUrl(at(10), at(30), first));
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-10T00:10');
	await expect(page.getByLabel('공사 · 변경일 조회', { exact: true })).not.toBeChecked();
	await navigateEntry(page, `/collection-coverage/requests?recoveryKey=${key}`);
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	await expect(page.getByRole('button', { name: '같은 요청 다시 전송' })).toHaveCount(0);
});

test('list failure and refresh do not discard uncertain key or fixed retry body; receipt survives paging', async ({
	page
}) => {
	const posts: Record<string, unknown>[] = [];
	let listReads = 0;
	await page.route(
		(url) => url.pathname === endpoint,
		async (route) => {
			if (route.request().method() === 'GET') {
				listReads++;
				if (listReads === 2) return fail(route, 503);
				const params = new URL(route.request().url()).searchParams;
				return ok(
					route,
					pageOf(
						[receipt({ requestKey: key }), { ...receipt({ requestKey: key }), requestId: '2' }],
						Number(params.get('page') ?? 0),
						Number(params.get('size') ?? 1)
					)
				);
			}
			const body = route.request().postDataJSON();
			posts.push(body);
			if (posts.length === 1) return fail(route, 408);
			return ok(route, receipt(body), 202);
		}
	);
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.goto(entryUrl() + '&size=1');
	await expect(page.getByRole('region', { name: '접수 요청 목록 표' })).toBeVisible();
	expect(listReads).toBe(1);
	await preview(page);
	await send(page);
	await expect(page).toHaveURL(/recoveryKey=/);
	const recoveryUrl = page.url();
	expect(listReads).toBe(1);
	await page.getByRole('button', { name: '요청 목록 새로고침' }).click();
	await expect(page.getByRole('alert').filter({ hasText: '목록 조회' })).toBeVisible();
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	await expect(page).toHaveURL(recoveryUrl);
	await page.getByRole('button', { name: '요청 목록 새로고침' }).click();
	await expect(
		page.getByText('미해결 접수를 확인한 뒤 목록 페이지를 이동할 수 있습니다.', { exact: false })
	).toBeVisible();
	await page.getByRole('button', { name: '같은 요청 다시 전송' }).click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	expect(posts).toHaveLength(2);
	expect(posts[1]).toEqual(posts[0]);
	await expect(page).not.toHaveURL(/recoveryKey=|from=|groups=/);
	await expect(page.getByRole('link', { name: '다음 페이지', exact: true })).not.toHaveAttribute(
		'href',
		/recoveryKey=|from=|groups=/
	);
	await page.getByRole('link', { name: '다음 페이지', exact: true }).click();
	await expect(page).toHaveURL(/page=1/);
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	expect(posts).toHaveLength(2);
	await navigateEntry(page, '/collection-coverage/requests?page=9&size=1');
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	await page.getByRole('link', { name: '목록 첫 페이지로' }).click();
	await expect(page).toHaveURL(/page=0/);
	await expect(page).not.toHaveURL(/recoveryKey=|from=|groups=/);
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
});

test('detail shows real targets and independent page recovery without invented run history', async ({
	page
}) => {
	const seen: URLSearchParams[] = [];
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		const params = new URL(route.request().url()).searchParams;
		seen.push(params);
		return ok(route, detail(undefined, params));
	});
	await page.goto(
		'/collection-coverage/requests/9007199254740993?targetPage=9&targetSize=1&intervalPage=9&intervalSize=1'
	);
	await expect(page.getByText('이 페이지에 대상이 없습니다.', { exact: false })).toBeVisible();
	await page.getByRole('link', { name: '대상 첫 페이지로' }).click();
	await expect(page).toHaveURL(/targetPage=0.*intervalPage=9/);
	await expect(page.getByRole('article', { name: '대상 9223372036854775806' })).toContainText(
		'00:10:00 미만'
	);
	await expect(page.getByText('연결된 시도 없음')).toBeVisible();
	await page.getByRole('link', { name: '판정 구간 첫 페이지로' }).click();
	await expect(page).toHaveURL(/targetPage=0.*intervalPage=0/);
	await page
		.getByRole('group', { name: '판정 구간 페이지' })
		.getByRole('link', { name: '다음 페이지' })
		.click();
	await expect(page).toHaveURL(/targetPage=0.*intervalPage=1/);
	await expect(page.getByRole('heading', { name: '공사 · 등록일 조회 · 접수 구간' })).toBeVisible();
	expect(seen.at(-1)?.get('targetPage')).toBe('0');
	await page.setViewportSize({ width: 390, height: 844 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
	await page.screenshot({
		path: '.svelte-kit/mat226-range-browser/detail-390.png',
		fullPage: true
	});
});

test('out of range list returns to its first page with the original entry preserved', async ({
	page
}) => {
	await page.route(
		(url) => url.pathname === endpoint,
		(route) => {
			expect(route.request().method()).toBe('GET');
			const params = new URL(route.request().url()).searchParams;
			return ok(
				route,
				pageOf(
					[receipt({ requestKey: key })],
					Number(params.get('page') ?? 0),
					Number(params.get('size') ?? 1)
				)
			);
		}
	);
	await page.goto(entryUrl() + '&page=9&size=1');
	await page.getByRole('link', { name: '목록 첫 페이지로' }).click();
	await expect(page).toHaveURL(/page=0/);
	expect(new URL(page.url()).searchParams.get('from')).toBe(at(0).replace('.000Z', 'Z'));
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-10T00:00');
	await expect(page.getByRole('region', { name: '접수 요청 목록 표' })).toBeVisible();
	await page.setViewportSize({ width: 390, height: 844 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
	await page.screenshot({ path: '.svelte-kit/mat226-range-browser/list-390.png', fullPage: true });
});

test('navigation in progress prevents POST at the actual before and after navigate boundary', async ({
	page
}) => {
	let finishDetail: (() => Promise<void>) | null = null;
	let posts = 0;
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		await fail(route, 503);
	});
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		finishDetail = () => ok(route, detail());
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await navigateEntry(page, '/collection-coverage/requests/9007199254740993');
	await expect.poll(() => finishDetail !== null).toBe(true);
	await expect(page.getByRole('button', { name: '접수 내용 확인', exact: true })).toBeDisabled();
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toBeDisabled();
	expect(posts).toBe(0);
	await finishDetail!();
	await expect(page.getByRole('heading', { name: '실제 접수 대상', exact: true })).toBeVisible();
	expect(posts).toBe(0);
});

test('a later explicit detail navigation wins over a late earlier detail response', async ({
	page
}) => {
	let late: (() => Promise<void>) | null = null;
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		late = () => ok(route, detail());
	});
	await page.route(`**${endpoint}/2?*`, (route) => {
		const value = detail();
		value.request.requestId = '2';
		return ok(route, value);
	});
	await page.goto('/collection-coverage/requests');
	await navigateEntry(page, '/collection-coverage/requests/9007199254740993');
	await expect.poll(() => late !== null).toBe(true);
	await navigateEntry(page, '/collection-coverage/requests/2');
	await expect(page.getByRole('heading', { name: '요청 2', exact: true })).toBeVisible();
	await late!();
	await expect(page.getByText('요청 ID: 2', { exact: true })).toBeVisible();
	await expect(page).toHaveURL(/requests\/2$/);
	await expect(page.getByText('요청 ID: 9007199254740993')).toHaveCount(0);
});

test('detail read error is explicit and manual refresh preserves unknown facts instead of success', async ({
	page
}) => {
	let reads = 0;
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		reads++;
		if (reads === 1) return fail(route, 403);
		const value = detail();
		value.targets.items[0].status = 'FUTURE_STATUS';
		return ok(route, value);
	});
	await page.goto('/collection-coverage/requests/9007199254740993');
	await expect(page.getByRole('alert')).toContainText('권한이 없습니다');
	await expect(page.getByRole('heading', { name: '실제 접수 대상', exact: true })).toHaveCount(0);
	expect(reads).toBe(1);
	await page.getByRole('button', { name: '요청 상세 새로고침' }).click();
	await expect(page.getByText('미지원 상태 (FUTURE_STATUS)')).toBeVisible();
	await expect(
		page.getByRole('article', { name: '대상 9223372036854775806' }).locator('[data-tone="success"]')
	).toHaveCount(0);
	expect(reads).toBe(2);
});

test('manual detail reads preserve queued preparation and actual running IDs without completion or POST', async ({
	page
}, testInfo) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.route(`**${sessionPath}`, (route) => ok(route, sessionData(['COLLECTION_RUN_READ'])));
	let reads = 0;
	let posts = 0;
	page.on('request', (request) => {
		if (new URL(request.url()).pathname.startsWith('/api/') && request.method() === 'POST') posts++;
	});
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		if (route.request().method() !== 'GET') {
			return fail(route, 405);
		}
		const value = detail();
		const current = reads++;
		Object.assign(value.targets.items[0], {
			status: current < 2 ? 'QUEUED' : current === 2 ? 'RUNNING' : 'FUTURE_STATUS',
			attemptId: current === 0 ? null : '9223372036854775807',
			runId: current < 2 ? null : 9007199254740991
		});
		return ok(route, value);
	});
	await page.goto('/collection-coverage/requests/9007199254740993');
	const target = page.getByRole('article', { name: '대상 9223372036854775806' });
	await expect(target.getByText('실행 대기 (QUEUED)', { exact: true })).toBeVisible();
	await expect(target.getByText('연결된 시도 없음')).toBeVisible();
	await expect(page.getByText('접수됨', { exact: true })).toBeVisible();
	for (const label of [
		'실행 준비됨 · 실행 대기 (QUEUED)',
		'실행 중 (RUNNING)',
		'미지원 상태 (FUTURE_STATUS)'
	]) {
		await page.getByRole('button', { name: '요청 상세 새로고침' }).click();
		await expect(target.getByText(label, { exact: true })).toBeVisible();
		await expect(target.getByText('9223372036854775807', { exact: true })).toBeVisible();
		await expect(target.getByText('종료 아님', { exact: true })).toBeVisible();
		await expect(target.locator('[data-tone="success"]')).toHaveCount(0);
		if (reads >= 3)
			await expect(target.getByText('9007199254740991', { exact: true })).toBeVisible();
		else await expect(target.getByText('연결된 실행 없음')).toBeVisible();
		if (reads === 2 || reads === 3)
			await target.screenshot({ path: testInfo.outputPath(`step5-binding-${reads}-390.png`) });
	}
	await expect(target.locator('[data-tone="neutral"]')).toHaveCount(1);
	await expect(page.getByRole('button', { name: /접수|재전송|미리보기/ })).toHaveCount(0);
	expect(reads).toBe(4);
	expect(posts).toBe(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('manual terminal reads distinguish retry, success and review without claiming whole-request success', async ({
	page
}, testInfo) => {
	await page.setViewportSize({ width: 320, height: 844 });
	await page.route(`**${sessionPath}`, (route) => ok(route, sessionData(['COLLECTION_RUN_READ'])));
	let reads = 0;
	let posts = 0;
	page.on('request', (request) => {
		if (new URL(request.url()).pathname.startsWith('/api/') && request.method() === 'POST') posts++;
	});
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		const value = detail();
		const current = reads++;
		const terminal = current > 0;
		Object.assign(value.request, {
			terminal,
			activeTargetCount: terminal ? 0 : 1,
			pollAfterSeconds: terminal ? null : 5
		});
		Object.assign(value.targets.items[0], {
			status: current === 0 ? 'RETRY_WAIT' : current === 1 ? 'SUCCEEDED' : 'NEEDS_REVIEW',
			terminal,
			attemptId: current < 2 ? '9223372036854775807' : null,
			runId: current < 2 ? 42 : null
		});
		return ok(route, value);
	});
	await page.goto('/collection-coverage/requests/9007199254740993');
	const target = page.getByRole('article', { name: '대상 9223372036854775806' });
	await expect(target.getByText('재시도 대기 (RETRY_WAIT)', { exact: true })).toBeVisible();
	await expect(page.getByText('1개 · 서버 전체 집계', { exact: true })).toBeVisible();
	await expect(page.getByText('접수됨', { exact: true })).toBeVisible();
	for (const label of ['수집 성공 (SUCCEEDED)', '검토 필요 · 자동 처리 종료 (NEEDS_REVIEW)']) {
		await page.getByRole('button', { name: '요청 상세 새로고침' }).click();
		await expect(target.getByText(label, { exact: true })).toBeVisible();
		await expect(page.getByText('처리 종료', { exact: true })).toBeVisible();
		await expect(page.getByText('0개 · 서버 전체 집계', { exact: true })).toBeVisible();
		await expect(
			page.getByText('접수된 요청의 처리가 종료됐습니다.', { exact: false })
		).toContainText('원래 선택 전체의 수집 성공을 뜻하지 않습니다.');
		await expect(target.locator('[data-tone="success"]')).toHaveCount(reads === 2 ? 1 : 0);
	}
	await expect(target.getByText('연결된 시도 없음')).toBeVisible();
	await expect(target.locator('[data-tone="warning"]')).toHaveCount(1);
	expect(reads).toBe(3);
	expect(posts).toBe(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	await page.screenshot({
		path: testInfo.outputPath('step6-terminal-review-320.png'),
		fullPage: true
	});
});

test('invalid partial entry is an explicit error even when the list page is out of range', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.route(
		(url) => url.pathname === endpoint,
		(route) => ok(route, pageOf([receipt({ requestKey: key })], 9, 1))
	);
	await page.goto('/collection-coverage/requests?from=2026-09-09T15%3A00%3A00Z&page=9&size=1');
	await expect(page.getByRole('alert')).toContainText('요청 입력 URL 오류');
	await expect(
		page.getByText('잘못된 선택으로 페이지 링크를 만들지 않습니다.', { exact: false })
	).toBeVisible();
	await expect(page.getByRole('link', { name: '목록 첫 페이지로' })).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('zero total at a high page uses real first-page recovery rather than an impossible page counter', async ({
	page
}) => {
	await page.goto('/collection-coverage/requests?page=99&size=1');
	await expect(page.getByText('접수된 요청이 없습니다.')).toBeVisible();
	await expect(page.getByText('100 / 1 페이지')).toHaveCount(0);
	await page.getByRole('link', { name: '목록 첫 페이지로' }).click();
	await expect(page).toHaveURL(/page=0/);
	await expect(page.getByText('1 / 1 페이지')).toBeVisible();
	await page.route(`**${endpoint}/9007199254740993?*`, (route) => {
		const params = new URL(route.request().url()).searchParams;
		const p = plan('MISSING_ONLY', true);
		return ok(route, {
			request: receipt({ requestKey: key }, true),
			targets: pageOf([], Number(params.get('targetPage') ?? 0), 20),
			intervals: pageOf([...p.selectedIntervals, ...p.excludedIntervals])
		});
	});
	await navigateEntry(page, '/collection-coverage/requests/9007199254740993?targetPage=99');
	await expect(page.getByText('실행 대상이 없습니다.')).toBeVisible();
	await page.getByRole('link', { name: '대상 첫 페이지로' }).click();
	await expect(page).toHaveURL(/targetPage=0/);
	await expect(page.getByRole('link', { name: '대상 첫 페이지로' })).toHaveCount(0);
});

test('read-only direct URL blocks UI and forged preview events but retains UUID GET recovery after reload', async ({
	page
}) => {
	await page.route(`**${sessionPath}`, (route) => ok(route, sessionData(['COLLECTION_RUN_READ'])));
	let previews = 0;
	let posts = 0;
	let recoveries = 0;
	await page.route(`**${previewEndpoint}`, (route) => {
		previews++;
		return fail(route, 403);
	});
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		await fail(route, 403);
	});
	await page.route(`**${endpoint}/by-key/*`, (route) => {
		recoveries++;
		return ok(route, receipt({ requestKey: key }));
	});
	await page.goto(entryUrl());
	await expect(page.getByRole('button', { name: '미리보기 확인', exact: true })).toBeDisabled();
	await page.locator('form').dispatchEvent('submit');
	await page.setViewportSize({ width: 390, height: 844 });
	await page.screenshot({
		path: '.svelte-kit/mat226-range-browser/step4-read-only-390.png',
		fullPage: true
	});
	expect(previews).toBe(0);
	expect(posts).toBe(0);
	await navigateEntry(page, `/collection-coverage/requests?recoveryKey=${key}`);
	await expect(page).toHaveURL(new RegExp(`recoveryKey=${key}`));
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	await page.reload();
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	await expect(page.getByRole('button', { name: '새 요청 작성' })).toBeDisabled();
	expect(recoveries).toBe(1);
	expect(posts).toBe(0);
});

test('permission loss closes only the unsent confirmation and rejects scripted submit events', async ({
	page
}) => {
	let permissions = ['COLLECTION_RUN_READ', 'MANUAL_COLLECTION_OPERATE'];
	let posts = 0;
	await page.route(`**${sessionPath}`, (route) => ok(route, sessionData(permissions)));
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		await fail(route, 403);
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await page.getByRole('button', { name: '접수 내용 확인', exact: true }).click();
	permissions = ['COLLECTION_RUN_READ'];
	await refreshSession(page);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: '접수 내용 확인', exact: true })).toBeDisabled();
	await page.getByRole('button', { name: '접수 내용 확인', exact: true }).dispatchEvent('click');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	expect(posts).toBe(0);
});

test('permission loss keeps in-flight response and forbids uncertain retry while allowing same-key GET', async ({
	page
}) => {
	let permissions = ['COLLECTION_RUN_READ', 'MANUAL_COLLECTION_OPERATE'];
	let finish: (() => Promise<void>) | null = null;
	let posts = 0;
	let submitted: Record<string, unknown> = {};
	await page.route(`**${sessionPath}`, (route) => ok(route, sessionData(permissions)));
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		submitted = route.request().postDataJSON();
		finish = () => fail(route, 408);
	});
	await page.route(`**${endpoint}/by-key/*`, (route) => ok(route, receipt(submitted)));
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await send(page);
	await expect.poll(() => finish !== null).toBe(true);
	const requestUrl = page.url();
	permissions = ['COLLECTION_RUN_READ'];
	await refreshSession(page);
	await expect(page).toHaveURL(requestUrl);
	await expect(page.getByRole('heading', { name: '접수 응답을 기다리고 있습니다' })).toBeVisible();
	await finish!();
	await expect(page.getByRole('heading', { name: '접수 결과가 불명확합니다' })).toBeVisible();
	const retryButton = page.getByRole('button', { name: '같은 요청 다시 전송' });
	await expect(retryButton).toBeDisabled();
	await retryButton.dispatchEvent('click');
	expect(posts).toBe(1);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	expect(posts).toBe(1);
});

test('a successful in-flight receipt survives permission loss without a new key or a second POST', async ({
	page
}) => {
	let permissions = ['COLLECTION_RUN_READ', 'MANUAL_COLLECTION_OPERATE'];
	let finish: (() => Promise<void>) | null = null;
	let posts = 0;
	await page.route(`**${sessionPath}`, (route) => ok(route, sessionData(permissions)));
	await page.route(`**${previewEndpoint}`, (route) => ok(route, plan()));
	await page.route(`**${endpoint}`, async (route) => {
		if (await listGet(route)) return;
		posts++;
		const body = route.request().postDataJSON();
		finish = () => ok(route, receipt(body), 202);
	});
	await page.goto('/collection-coverage/requests');
	await preview(page);
	await send(page);
	await expect.poll(() => finish !== null).toBe(true);
	permissions = [];
	await refreshSession(page);
	await finish!();
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();
	await expect(page.getByRole('button', { name: '새 요청 작성' })).toBeDisabled();
	await expect(page).not.toHaveURL(/recoveryKey=/);
	expect(posts).toBe(1);
});
