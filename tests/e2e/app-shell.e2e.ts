import { expect, test } from '@playwright/test';

test('renders the administrator shell', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { name: '시스템 개요' })).toBeVisible();
	await expect(page.getByText('Mate', { exact: true })).toBeVisible();
});
