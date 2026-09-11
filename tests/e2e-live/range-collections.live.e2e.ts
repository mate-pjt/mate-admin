import { expect, test, type Page, type Response } from '@playwright/test';

const ROOT = '/api/v1/admin/nara';
const DATE = '2026-09-01';
const START = '2026-09-01T01:00:00Z';
const END = '2026-09-01T01:30:00Z';
const GROUP = { sourceOperation: 'GET_BID_PBLANC_LIST_INFO_CNSTWK', queryType: 'REGISTERED_AT' };

/** 안전한 테스트 ID만 증거로 남기고 인증 헤더/원문 응답 전체를 출력하지 않는다. */
function id(value: unknown): string {
	if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value))
		throw new Error('Expected decimal string ID');
	return value;
}

/** 기존 runId wire 계약은 JSON 정수다. 안전 범위 밖 숫자나 문자열을 허용하지 않는다. */
function runIdentity(value: unknown): string {
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
		throw new Error('Expected a safe positive JSON integer run ID');
	}
	return String(value);
}

/** 실제 브라우저가 받은 Backend CommonResponse를 읽는다. API 응답을 대체하지 않는다. */
async function data(response: Response) {
	expect(response.ok()).toBe(true);
	const envelope = await response.json();
	expect(envelope.isSuccess).toBe(true);
	expect(envelope.data).toBeDefined();
	return envelope.data;
}

/** UI 동작으로 발생한 실제 요청만 기다리며 브라우저에서 내부 endpoint를 호출하지 않는다. */
function responseAt(page: Page, path: string, method = 'GET') {
	return page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === path && response.request().method() === method,
		{ timeout: 35_000 }
	);
}

test('real Backend receipt and Airflow completion become visible in Admin coverage', async ({
	page,
	context,
	baseURL
}, testInfo) => {
	const sessionKey = process.env.MATE_LIVE_SESSION_KEY;
	if (!sessionKey || !/^[a-f0-9]{64}$/.test(sessionKey) || !baseURL)
		throw new Error('Isolated live runtime is required');
	const pageSize = Number(process.env.MATE_LIVE_PAGE_SIZE);
	const maxWait = Number(process.env.MATE_LIVE_WAIT_MS);
	const multiPage = process.env.MATE_LIVE_SCENARIO === 'FORCE_MULTIPAGE';
	const withDetails = process.env.MATE_LIVE_SCENARIO === 'FORCE_DETAILS';
	const forced = multiPage || withDetails;
	const end = withDetails ? '2026-09-01T01:01:00Z' : END;
	if (
		(process.env.MATE_LIVE_SCENARIO && !multiPage && !withDetails) ||
		pageSize !== (multiPage ? 10 : 100) ||
		!Number.isInteger(maxWait) ||
		maxWait < 1000 ||
		maxWait > 600_000
	) {
		throw new Error('Approved real-source scenario, page size and bounded wait are required');
	}
	await context.addCookies([
		{
			name: 'mate_live_session',
			value: sessionKey,
			url: baseURL,
			httpOnly: true,
			sameSite: 'Strict',
			secure: false
		}
	]);
	let createPosts = 0;
	const forbiddenRequests: string[] = [];
	// 응답 fixture는 만들지 않는다. 이 테스트 소유 Admin origin 밖의 브라우저 통신만 차단한다.
	await context.route('**/*', async (route) => {
		const url = new URL(route.request().url());
		if (url.origin !== baseURL || url.pathname.startsWith('/internal')) {
			forbiddenRequests.push('unexpected browser destination');
			await route.abort();
		} else await route.continue();
	});
	page.on('request', (request) => {
		const url = new URL(request.url());
		if (url.pathname === `${ROOT}/range-collection-requests` && request.method() === 'POST')
			createPosts++;
		if (
			url.pathname.startsWith('/internal') ||
			request.headers().authorization ||
			request.headers()['x-internal-api-token']
		)
			forbiddenRequests.push('forbidden browser request');
	});

	const initialRange = responseAt(page, `${ROOT}/collection-coverage`);
	await page.goto(
		`/collection-coverage?startDate=${DATE}&endDate=${DATE}&businessType=CONSTRUCTION`
	);
	await data(await initialRange);
	await expect(page.getByRole('alert')).toHaveCount(0);
	const initialDay = responseAt(page, `${ROOT}/collection-coverage/days/${DATE}`);
	await page.goto(`/collection-coverage/days/${DATE}?businessType=CONSTRUCTION`);
	const before = await data(await initialDay);
	expect(before.slots).toHaveLength(48);
	const initialSlot = before.slots.find(
		(slot: { windowStart: string }) => Date.parse(slot.windowStart) === Date.parse(START)
	);
	expect(initialSlot).toBeDefined();
	const initialGroup = initialSlot.listCoverage.groups.find(
		(group: typeof GROUP) =>
			group.sourceOperation === GROUP.sourceOperation && group.queryType === GROUP.queryType
	);
	expect(initialGroup.coverageStatus).toBe(forced ? 'VERIFIED' : 'MISSING');
	if (forced) {
		expect(before.evidence.some((item: { runId: unknown }) => item.runId === 1)).toBe(true);
	}

	const entry = new URLSearchParams({
		from: START,
		to: end,
		groups: `${GROUP.sourceOperation}/${GROUP.queryType}`
	});
	await page.goto(`/collection-coverage/requests?${entry}`);
	await expect(page.getByLabel('시작 시각 (포함, KST)')).toHaveValue('2026-09-01T10:00');
	await expect(page.getByLabel('종료 시각 (제외, KST)')).toHaveValue(
		withDetails ? '2026-09-01T10:01' : '2026-09-01T10:30'
	);
	await page.getByLabel('원천 페이지 크기').fill(String(pageSize));
	if (forced) await page.getByLabel('수집 방식').selectOption('FORCE');
	if (withDetails)
		await page
			.getByRole('combobox', { name: '수집 범위', exact: true })
			.selectOption('LIST_WITH_DETAILS');
	const previewResponse = responseAt(page, `${ROOT}/range-collection-previews`, 'POST');
	await page.getByRole('button', { name: '미리보기 확인', exact: true }).click();
	const preview = await data(await previewResponse);
	expect(preview.pageSize).toBe(pageSize);
	expect(preview.mode).toBe(forced ? 'FORCE' : 'MISSING_ONLY');
	expect(preview.forceConfirmationRequired).toBe(forced);
	if (withDetails) expect(preview.collectionProfile).toBe('LIST_WITH_DETAILS');
	expect(preview.noAction).toBe(false);
	expect(preview.executableTargets).toHaveLength(1);
	expect(preview.normalizedSelection.expectedGroups).toEqual([GROUP]);
	expect(Date.parse(preview.executableTargets[0].windowStart)).toBe(Date.parse(START));
	expect(Date.parse(preview.executableTargets[0].windowEndExclusive)).toBe(Date.parse(end));
	await page.getByLabel('접수 사유 (1~500자)').fill('MAT224 isolated live E2E');
	if (forced) {
		await page
			.getByLabel('선택한 범위를 다시 확인하며, 추가 요청 비용과 제외·경합 구간을 확인했습니다.')
			.check();
	}
	await page.getByRole('button', { name: '접수 내용 확인', exact: true }).click();
	const receiptResponse = responseAt(page, `${ROOT}/range-collection-requests`, 'POST');
	await page.getByRole('button', { name: '확인 후 접수', exact: true }).click();
	const receiptHttp = await receiptResponse;
	expect(receiptHttp.status()).toBe(202);
	const receipt = await data(receiptHttp);
	expect(receipt.pageSize).toBe(pageSize);
	if (withDetails) expect(receipt.collectionProfile).toBe('LIST_WITH_DETAILS');
	const requestId = id(receipt.requestId);
	if (multiPage) expect(requestId).not.toBe('1');
	if (withDetails) expect(['1', '2']).not.toContain(requestId);
	expect(receipt.requestKey).toMatch(/^[a-f0-9-]{36}$/);
	expect(receipt.status).toBe('ACCEPTED');
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();

	// 새로고침 뒤 원래 키의 UI 조회만 수행한다. 두 번째 POST나 응답 유실을 인위적으로 만들지 않는다.
	await page.goto(`/collection-coverage/requests?recoveryKey=${receipt.requestKey}`);
	await page.reload();
	const recoveryResponse = responseAt(
		page,
		`${ROOT}/range-collection-requests/by-key/${receipt.requestKey}`
	);
	await page.getByRole('button', { name: '원래 요청 확인', exact: true }).click();
	const recovered = await data(await recoveryResponse);
	expect(recovered.requestId).toBe(requestId);
	await expect(page.getByRole('heading', { name: '요청 접수증' })).toBeVisible();

	const detailPath = `${ROOT}/range-collection-requests/${requestId}`;
	const firstDetail = responseAt(page, detailPath);
	await page.getByRole('link', { name: '요청 상세 보기', exact: true }).click();
	let detail = await data(await firstDetail);
	expect(detail.targets.items).toHaveLength(1);
	const targetId = id(detail.targets.items[0].targetId);
	console.log(`LIVE_ACCEPTED requestId=${requestId} targetId=${targetId}`);
	// 실제 dispatcher/worker가 수행하는 작업을 기다리며 기존 수동 새로고침 UX만 사용한다.
	await expect
		.poll(
			async () => {
				const next = responseAt(page, detailPath);
				await page.getByRole('button', { name: '요청 상세 새로고침', exact: true }).click();
				detail = await data(await next);
				const target = detail.targets.items.find(
					(item: { targetId: string }) => item.targetId === targetId
				);
				if (!target) throw new Error('Accepted target disappeared');
				return target.terminal;
			},
			{ timeout: maxWait, intervals: [5000], message: 'Actual Airflow target must complete' }
		)
		.toBe(true);
	const target = detail.targets.items[0];
	await testInfo.attach('safe-target-terminal', {
		body: JSON.stringify({
			requestId,
			targetId,
			status: target.status,
			attemptId: target.attemptId,
			runId: target.runId,
			activeTargetCount: detail.request.activeTargetCount,
			operations: target.operations
		}),
		contentType: 'application/json'
	});
	// 호출 한도·운영 종료도 실제 terminal로 즉시 기록하고 성공으로 바꾸거나 새 요청을 만들지 않는다.
	expect(target.status).toBe('SUCCEEDED');
	if (withDetails) {
		const expected = [
			'BID_NOTICE_LIST',
			'LICENSE_LIMIT',
			'PARTICIPATION_REGION',
			'BASE_AMOUNT',
			'BID_RESULT'
		];
		expect(
			target.operations.map((operation: { operation: string }) => operation.operation).sort()
		).toEqual([...expected].sort());
		for (const operation of target.operations) {
			expect(operation.status).toBe('COMPLETED');
			for (const key of [
				'sourcePayloadCount',
				'pendingPayloadCount',
				'processedPayloadCount',
				'partiallyProcessedPayloadCount',
				'failedPayloadCount',
				'itemCount',
				'failedItemCount'
			]) {
				expect(Number.isSafeInteger(operation[key]) && operation[key] >= 0).toBe(true);
			}
			expect(operation.sourcePayloadCount).toBe(
				operation.pendingPayloadCount +
					operation.processedPayloadCount +
					operation.partiallyProcessedPayloadCount +
					operation.failedPayloadCount
			);
			expect(operation.pendingPayloadCount).toBe(0);
			expect(operation.failedItemCount).toBeLessThanOrEqual(operation.itemCount);
		}
		await expect(
			page.getByRole('heading', { name: '최근 시도의 단계별 처리', exact: true })
		).toBeVisible();
	}
	const runId = runIdentity(target.runId);
	if (multiPage) expect(runId).not.toBe('1');
	const attemptId = id(target.attemptId);
	expect(detail.request.activeTargetCount).toBe(0);
	expect(target.terminal).toBe(true);
	await expect(page.getByText('수집 성공 (SUCCEEDED)', { exact: true })).toBeVisible();
	// 최초 실패를 숨기지 않고 같은 15초 기대를 유지하며, 원문·자격증명 없는 reload 관측만 남긴다.
	const reloadStarted = Date.now();
	const reloadResponses: { path: string; status: number; elapsedMs: number }[] = [];
	let pageErrorCount = 0;
	const recordResponse = (response: Response) => {
		const path = new URL(response.url()).pathname;
		if (path.startsWith('/api/'))
			reloadResponses.push({
				path,
				status: response.status(),
				elapsedMs: Date.now() - reloadStarted
			});
	};
	const recordPageError = () => {
		pageErrorCount++;
	};
	page.on('response', recordResponse);
	page.on('pageerror', recordPageError);
	try {
		await page.reload();
		await expect(page.getByText('수집 성공 (SUCCEEDED)', { exact: true })).toBeVisible();
	} finally {
		page.off('response', recordResponse);
		page.off('pageerror', recordPageError);
		const observation = {
			requestId,
			elapsedMs: Date.now() - reloadStarted,
			reloadResponses,
			pageErrorCount,
			successVisible: await page.getByText('수집 성공 (SUCCEEDED)', { exact: true }).isVisible(),
			alertCount: await page.getByRole('alert').count(),
			createPosts,
			forbiddenRequestCount: forbiddenRequests.length
		};
		console.log(`LIVE_RELOAD ${JSON.stringify(observation)}`);
		await testInfo.attach('safe-reload-observation', {
			body: JSON.stringify(observation),
			contentType: 'application/json'
		});
	}

	const finalDay = responseAt(page, `${ROOT}/collection-coverage/days/${DATE}`);
	await page.goto(`/collection-coverage/days/${DATE}?businessType=CONSTRUCTION`);
	const after = await data(await finalDay);
	const slot = after.slots.find(
		(item: { windowStart: string }) => Date.parse(item.windowStart) === Date.parse(START)
	);
	const group = slot.listCoverage.groups.find(
		(item: typeof GROUP) =>
			item.sourceOperation === GROUP.sourceOperation && item.queryType === GROUP.queryType
	);
	expect(group.coverageStatus).toBe('VERIFIED');
	const evidence = after.evidence.find(
		(item: { runId: unknown; sourceOperation: string; queryType: string }) =>
			item.runId === target.runId &&
			item.sourceOperation === GROUP.sourceOperation &&
			item.queryType === GROUP.queryType
	);
	expect(evidence).toBeDefined();
	if (withDetails) {
		expect(Date.parse(evidence.windowStart)).toBe(Date.parse(START));
		expect(Date.parse(evidence.windowEndExclusive)).toBe(Date.parse(end));
	}
	expect(runIdentity(evidence.runId)).toBe(runId);
	const totalCount: unknown = evidence.totalCount;
	const pageCount: unknown = evidence.pageCount;
	if (
		typeof totalCount !== 'number' ||
		!Number.isSafeInteger(totalCount) ||
		totalCount < 0 ||
		typeof pageCount !== 'number' ||
		!Number.isSafeInteger(pageCount) ||
		pageCount < 1
	) {
		throw new Error('Actual evidence must contain safe nonnegative total and positive page count');
	}
	// Backend verifier와 같은 전체 페이지 계약이다. 0건은 정상 첫 페이지이지 데이터 저장 증명은 아니다.
	const expectedPageCount = Math.max(1, Math.ceil(totalCount / pageSize));
	expect(pageCount).toBe(expectedPageCount);
	expect(pageCount).toBeLessThanOrEqual(20);
	if (multiPage) expect(pageCount).toBeGreaterThanOrEqual(2);
	await page.getByRole('button', { name: /^10:00–10:30 KST/ }).click();
	const groupEvidence = page.getByRole('article', { name: '공사 · 등록일 조회 근거', exact: true });
	await expect(
		groupEvidence.getByText(
			`실행 #${runId} · ${pageCount.toLocaleString('ko-KR')}페이지 · 원문 ${totalCount.toLocaleString('ko-KR')}행`,
			{ exact: true }
		)
	).toBeVisible();
	expect(createPosts).toBe(1);
	expect(forbiddenRequests).toEqual([]);
	await expect(page.getByRole('alert')).toHaveCount(0);
	await testInfo.attach('safe-live-identities', {
		body: JSON.stringify({
			requestId,
			targetId,
			attemptId,
			runId,
			evidenceId: evidence.evidenceId,
			verifiedPageCount: pageCount,
			returnedTotalCount: totalCount,
			zeroResult: totalCount === 0,
			storageVerification:
				totalCount === 0 ? 'NOT_APPLICABLE_ZERO_ROWS' : 'REQUIRES_INDEPENDENT_DB_RECONCILIATION'
		}),
		contentType: 'application/json'
	});
	console.log(
		`LIVE_VERIFIED requestId=${requestId} attemptId=${attemptId} runId=${runId} pageCount=${pageCount} totalCount=${totalCount}`
	);
});
