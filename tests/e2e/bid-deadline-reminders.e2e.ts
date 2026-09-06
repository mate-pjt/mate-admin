/**
 * 실행 계약: Admin 저장소 루트에서 아래 명령으로 이 파일 전체를 검증한다.
 * CI=1 PUBLIC_ADMIN_AUTH_MODE=required PUBLIC_API_BASE_PATH=/api pnpm --config.verify-deps-before-run=false exec playwright test tests/e2e/bid-deadline-reminders.e2e.ts
 *
 * 모든 API 요청을 가로채는 mock 전용 브라우저 검증이며 실제 Backend·SMTP·scheduler 검증이 아니다.
 * Playwright webServer는 명령 환경을 상속하므로 required 인증과 /api 설정으로 새 build·preview를 실행한다.
 * CI=1은 현 config의 reuseExistingServer를 false로 만들어 기존 서버 재사용을 금지한다.
 * 실행 전 4173 리스너를 확인하고, 이미 사용 중이면 종료하거나 무단 재사용하지 말고 parent에게 보고한다.
 * 종료할 수 있는 서비스는 이 검증에서 직접 시작한 서비스뿐이다.
 */
import { expect, test, type Page } from '@playwright/test';

const path = '/api/v1/admin/bid-notice-deadline-reminder-rules';
const screen = '/operation-policies/deadline-reminders';
const initial = {
	id: 1,
	value: 3,
	unit: 'DAY',
	offsetMinutes: 4320,
	revision: 1,
	effectiveFrom: '2026-09-01T08:30:00+09:00',
	createdAt: '2026-09-01T08:30:00+09:00',
	updatedAt: '2026-09-01T08:30:00+09:00'
};

async function mock(page: Page, rules = [initial], permissions = ['OPERATION_POLICY_READ']) {
	const state = {
		rules: rules.map((r) => ({ ...r })),
		calls: [] as { method: string; url: string; body: Record<string, unknown> | null }[],
		status: 0,
		code: '',
		failRead: false,
		hold: null as Promise<void> | null
	};
	// All API traffic is intercepted; no real Backend is contacted by this suite.
	await page.route('**/api/**', async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		if (url.pathname === '/api/v1/admin/auth/session') {
			await route.fulfill({
				json: {
					isSuccess: true,
					data: {
						user: { id: 'test', name: '테스트 관리자', email: 'test@example.invalid' },
						roles: ['ADMIN'],
						permissions,
						csrfToken: 'mock-csrf',
						expiresAt: null
					}
				}
			});
			return;
		}
		if (!url.pathname.startsWith(path)) {
			await route.abort();
			return;
		}
		const method = request.method();
		state.calls.push({ method, url: request.url(), body: request.postDataJSON() });
		if (method === 'GET') {
			await route.fulfill(
				state.failRead
					? { status: 503, json: { isSuccess: false } }
					: { json: { isSuccess: true, data: state.rules } }
			);
			return;
		}
		expect(request.headers()['x-csrf-token']).toBe('mock-csrf');
		expect(request.headers()['x-internal-api-token']).toBeUndefined();
		if (state.hold) await state.hold;
		if (state.status) {
			await route.fulfill({ status: state.status, json: { isSuccess: false, code: state.code } });
			return;
		}
		const id = Number(url.pathname.split('/').at(-1));
		const body = request.postDataJSON();
		if (method === 'DELETE') {
			expect(url.searchParams.get('expectedRevision')).toBe(
				String(state.rules.find((r) => r.id === id)?.revision)
			);
			state.rules = state.rules.filter((r) => r.id !== id);
			await route.fulfill({ json: { isSuccess: true } });
			return;
		}
		const current = state.rules.find((r) => r.id === id);
		if (method === 'PUT') expect(body.expectedRevision).toBe(current?.revision);
		const saved = {
			...initial,
			...body,
			id: method === 'POST' ? Math.max(0, ...state.rules.map((r) => r.id)) + 1 : id,
			offsetMinutes: body.value * ({ DAY: 1440, HOUR: 60, MINUTE: 1 }[body.unit as 'DAY'] ?? 0),
			revision: method === 'POST' ? 1 : current!.revision + 1
		};
		state.rules = [...state.rules.filter((r) => r.id !== saved.id), saved];
		await route.fulfill({
			status: method === 'POST' ? 201 : 200,
			json: { isSuccess: true, data: saved }
		});
	});
	return state;
}

async function prepare(page: Page, value: string, unit: string) {
	await page.getByLabel('마감 전 간격', { exact: true }).fill(value);
	await page.getByRole('combobox', { name: '단위', exact: true }).selectOption(unit);
	await page.getByRole('button', { name: /^(추가 내용 확인|수정 내용 확인)$/ }).click();
}

test.describe('mock browser — MAT-179 (no real Backend)', () => {
	test('delete returns focus to the list when its trigger disappears', async ({ page }) => {
		await mock(page);
		await page.goto(screen);
		await page.getByRole('button', { name: '3일 전 규칙 삭제', exact: true }).click();
		await page.getByRole('button', { name: '변경 확인', exact: true }).click();
		await expect(page.getByRole('heading', { name: '활성 알림 규칙이 없습니다' })).toBeVisible();
		await expect(page.getByRole('heading', { name: '활성 알림 규칙', exact: true })).toBeFocused();
	});
	for (const outcome of ['network', 'malformed'] as const) {
		test(`create ${outcome} outcome is unknown and refresh never resends it`, async ({ page }) => {
			const state = await mock(page);
			let writes = 0;
			await page.route(`**${path}`, async (route) => {
				if (route.request().method() !== 'POST') {
					await route.fallback();
					return;
				}
				writes++;
				if (outcome === 'network') await route.abort('failed');
				else
					await route.fulfill({
						status: 201,
						body: 'broken json',
						contentType: 'application/json'
					});
			});
			await page.goto(screen);
			await prepare(page, '10', 'MINUTE');
			await page.getByRole('button', { name: '변경 확인', exact: true }).click();
			await expect(
				page.getByRole('status').filter({ hasText: '변경이 저장되었는지 확인할 수 없습니다' })
			).toBeVisible();
			await expect(page.getByLabel('마감 전 간격', { exact: true })).toBeDisabled();
			await page.getByRole('button', { name: '최신 목록 조회', exact: true }).click();
			await expect(page.getByLabel('마감 전 간격', { exact: true })).toBeEnabled();
			expect(writes).toBe(1);
			expect(state.calls.map((c) => c.method)).toEqual(['GET', 'GET']);
		});
	}
	test('navigation, three units, equivalent edit and empty persistence', async ({ page }) => {
		const state = await mock(page);
		await page.goto('/operation-policies');
		await expect(
			page.getByText('위 환경 선택과 아래 예시 정책의 적용', { exact: false })
		).toBeVisible();
		await page.getByRole('link', { name: '마감 사전 알림 간격 관리 →' }).click();
		await expect(page.getByRole('cell', { name: '3일 전', exact: true })).toBeVisible();
		for (const [value, unit, label] of [
			['6', 'DAY', '6일 전'],
			['5', 'HOUR', '5시간 전'],
			['10', 'MINUTE', '10분 전']
		]) {
			await prepare(page, value, unit);
			await expect(page.getByRole('dialog')).toContainText('과거 예정 시점은 소급하지');
			await page.getByRole('button', { name: '변경 확인', exact: true }).click();
			await expect(page.getByRole('cell', { name: label, exact: true })).toBeVisible();
		}
		await page.getByRole('button', { name: '3일 전 규칙 수정', exact: true }).click();
		await prepare(page, '72', 'HOUR');
		await expect(page.getByRole('dialog')).toContainText('기존 적용 시작을 유지');
		await page.getByRole('button', { name: '변경 확인', exact: true }).click();
		await expect(page.getByRole('cell', { name: '72시간 전', exact: true })).toBeVisible();
		expect(await page.locator('time').first().getAttribute('datetime')).toBe(initial.effectiveFrom);
		while (state.rules.length) {
			await page
				.getByRole('button', { name: /전 규칙 삭제$/ })
				.first()
				.click();
			await expect(page.getByRole('dialog')).toContainText(
				'이미 전달된 알림 이력은 삭제되지 않습니다'
			);
			await page.getByRole('button', { name: '변경 확인', exact: true }).click();
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await expect(page.getByRole('button', { name: '최신 목록 조회', exact: true })).toBeEnabled();
		}
		await expect(page.getByRole('heading', { name: '활성 알림 규칙이 없습니다' })).toBeVisible();
		await page.reload();
		await expect(page.getByRole('heading', { name: '활성 알림 규칙이 없습니다' })).toBeVisible();
		await page.getByRole('link', { name: '운영 정책으로' }).click();
		await expect(page).toHaveURL(/\/operation-policies$/);
	});

	test('raw validation and keyboard confirmation prevents premature or duplicate writes', async ({
		page
	}) => {
		const state = await mock(page);
		await page.goto(screen);
		for (const value of ['0', '-1', '1.5', '1e3', '1491309']) {
			await page.getByLabel('마감 전 간격', { exact: true }).fill(value);
			await expect(page.getByRole('button', { name: '추가 내용 확인' })).toBeDisabled();
			await expect(page.getByLabel('마감 전 간격', { exact: true })).toHaveAttribute(
				'aria-invalid',
				'true'
			);
		}
		await page.getByLabel('마감 전 간격', { exact: true }).fill('72');
		await page.getByRole('combobox', { name: '단위', exact: true }).selectOption('HOUR');
		await expect(
			page.getByText('같은 간격의 알림 규칙이 이미 있습니다.', { exact: true })
		).toBeVisible();
		await prepare(page, '10', 'MINUTE');
		const dialog = page.getByRole('dialog');
		await expect(dialog.getByRole('button', { name: '취소', exact: true })).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await expect(dialog.getByRole('button', { name: '변경 확인', exact: true })).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(dialog.getByRole('button', { name: '취소', exact: true })).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(page.getByRole('button', { name: '추가 내용 확인' })).toBeFocused();
		expect(state.calls.filter((c) => c.method !== 'GET')).toHaveLength(0);
		let release!: () => void;
		state.hold = new Promise<void>((resolve) => {
			release = resolve;
		});
		await prepare(page, '10', 'MINUTE');
		await dialog.getByRole('button', { name: '변경 확인', exact: true }).click();
		await expect(dialog).toHaveAttribute('aria-busy', 'true');
		await page.keyboard.press('Enter');
		await page.keyboard.press('Escape');
		await page.keyboard.press('Tab');
		await expect(dialog).toBeFocused();
		await expect(page.getByRole('cell', { name: '10분 전', exact: true })).toHaveCount(0);
		expect(state.calls.filter((c) => c.method === 'POST')).toHaveLength(1);
		release();
		await expect(page.getByRole('cell', { name: '10분 전', exact: true })).toBeVisible();
	});

	test('saved mutation and failed refresh retries reads only', async ({ page }) => {
		const state = await mock(page);
		await page.goto(screen);
		await prepare(page, '10', 'MINUTE');
		state.failRead = true;
		await page.getByRole('button', { name: '변경 확인', exact: true }).click();
		await expect(page.getByRole('status').filter({ hasText: '변경은 저장되었지만' })).toBeVisible();
		await expect(page.getByLabel('마감 전 간격', { exact: true })).toBeDisabled();
		await page.getByRole('button', { name: '최신 목록 조회', exact: true }).click();
		await expect(page.getByRole('button', { name: '최신 목록 조회', exact: true })).toBeEnabled();
		state.failRead = false;
		await page.getByRole('button', { name: '최신 목록 조회', exact: true }).click();
		await expect(page.getByRole('cell', { name: '10분 전', exact: true })).toBeVisible();
		expect(state.calls.map((c) => c.method)).toEqual(['GET', 'POST', 'GET', 'GET', 'GET']);
	});

	for (const [status, code, message] of [
		[400, 'BDR001', '간격은 양의 정수'],
		[404, 'BDR002', '규칙이 삭제되었거나'],
		[409, 'BDR003', '같은 간격의 알림 규칙'],
		[409, 'BDR004', '다른 관리자가'],
		[408, '', '변경이 저장되었는지'],
		[500, '', '변경이 저장되었는지'],
		[401, '', '세션이 만료'],
		[403, '', '권한이 없습니다']
	] as const) {
		test(`mutation failure ${status}/${code} is distinct and never resent`, async ({ page }) => {
			const state = await mock(page);
			await page.goto(screen);
			state.status = status;
			state.code = code;
			await page.getByRole('button', { name: '3일 전 규칙 삭제', exact: true }).click();
			await page.getByRole('button', { name: '변경 확인', exact: true }).click();
			await expect(page.getByRole('status').filter({ hasText: message })).toBeVisible();
			if (status !== 400)
				await expect(page.getByLabel('마감 전 간격', { exact: true })).toBeDisabled();
			state.status = 0;
			await page.getByRole('button', { name: '최신 목록 조회', exact: true }).click();
			await expect(
				page.getByRole('button', { name: '3일 전 규칙 삭제', exact: true })
			).toBeEnabled();
			expect(state.calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
			await expect(page.getByRole('dialog')).toHaveCount(0);
		});
	}

	test('permission denied prevents rule API access', async ({ page }) => {
		const state = await mock(page, [initial], []);
		await page.goto(screen);
		await expect(page.getByRole('heading', { name: '접근 권한이 없습니다' })).toBeVisible();
		expect(state.calls).toEqual([]);
	});
	test('initial read failure never masquerades as empty and explicitly recovers', async ({
		page
	}) => {
		const state = await mock(page, []);
		state.failRead = true;
		await page.goto(screen);
		await expect(page.getByRole('heading', { name: '목록을 불러오지 못했습니다' })).toBeVisible();
		await expect(page.getByRole('heading', { name: '활성 알림 규칙이 없습니다' })).toHaveCount(0);
		await expect(page.getByLabel('마감 전 간격', { exact: true })).toBeDisabled();
		state.failRead = false;
		await page.getByRole('button', { name: '최신 목록 조회', exact: true }).click();
		await expect(page.getByRole('heading', { name: '활성 알림 규칙이 없습니다' })).toBeVisible();
	});
});
