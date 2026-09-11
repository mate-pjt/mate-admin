import { defineConfig } from '@playwright/test';

/** 별도 loopback 인스턴스만 시작하며 기존 개발 서버나 기본 fixture suite를 재사용하지 않는다. */
function origin(name: string): URL {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is required`);
	const url = new URL(value);
	if (
		url.protocol !== 'http:' ||
		url.hostname !== '127.0.0.1' ||
		!url.port ||
		url.username ||
		url.password ||
		url.pathname !== '/' ||
		url.search ||
		url.hash
	) {
		throw new Error(`${name} must be a literal 127.0.0.1 HTTP origin with a port`);
	}
	return url;
}
const app = origin('MATE_LIVE_ADMIN_URL');
const relay = origin('MATE_LIVE_RELAY_URL');
if (app.origin === relay.origin) throw new Error('Admin and relay need separate ports');
if (process.env.MATE_LIVE_INTERNAL_API_TOKEN) {
	throw new Error('The Backend credential must exist only in the separate relay process');
}

export default defineConfig({
	testDir: './tests/e2e-live',
	testMatch: '**/*.live.e2e.ts',
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 900_000,
	expect: { timeout: 15_000 },
	outputDir: './test-results/live',
	reporter: [['list']],
	use: {
		baseURL: app.origin,
		browserName: 'chromium',
		serviceWorkers: 'block',
		trace: 'off',
		video: 'off',
		screenshot: 'only-on-failure',
		actionTimeout: 15_000,
		navigationTimeout: 30_000
	},
	webServer: {
		command: `node_modules/.bin/vite dev --host 127.0.0.1 --port ${app.port} --strictPort`,
		env: {
			PUBLIC_ADMIN_AUTH_MODE: 'required',
			PUBLIC_API_BASE_PATH: '/api',
			PUBLIC_BID_NOTICE_MOCK_ENABLED: 'false',
			MATE_BACKEND_URL: relay.origin
		},
		url: app.origin,
		timeout: 60_000,
		reuseExistingServer: false
	}
});
