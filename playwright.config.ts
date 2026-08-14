import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './tests/e2e',
	testMatch: '**/*.e2e.{ts,js}',
	use: {
		baseURL: 'http://127.0.0.1:4173'
	},
	webServer: {
		command: 'node_modules/.bin/vite build && node_modules/.bin/vite preview --host 127.0.0.1',
		env: {
			PUBLIC_BID_NOTICE_MOCK_ENABLED: 'true'
		},
		port: 4173,
		reuseExistingServer: !process.env.CI
	}
});
