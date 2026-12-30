import { test, expect } from '@playwright/test';
import { appName, previewText as sampleText, sampleText as mainText, home } from './app.fixture.js';

test.beforeEach(({ page }) => page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] }, headers: { 'access-control-allow-origin': '*' } }))); // never the real network

test('a fresh visit opens the Explanation, with the steps and a preview of the sample data', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/explain$/);
  await expect(page.locator('.tabs a').first()).toHaveText('Explanation');
  await expect(page.getByRole('link', { name: 'Explanation' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1, name: `What ${appName} does` })).toBeVisible();
  await expect(page.locator('.explain-steps li')).toHaveCount(5);
  const preview = page.locator('.explain-preview');
  await expect(preview.getByText(sampleText).first()).toBeVisible();
  await expect(preview.locator('[inert]')).toHaveCount(1);
  await expect(page.getByText(/^A preview with \d+ of the \d+ sample .+\. Nothing here is saved\.$/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await page.getByRole('button', { name: 'Try it with sample data' }).click();
  await expect(page.locator('.banners').getByRole('button', { name: 'Remove sample data' })).toBeVisible();
  await expect(page).not.toHaveURL(/#\/explain$/);
  await expect(page.locator('main').getByText(sampleText).first()).toBeVisible();
  await page.goto('./#/explain');
  await expect(page.getByRole('button', { name: /^Open / })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try it with sample data' })).toHaveCount(0);
});

test('the Sample Data tab shows every sample record, grouped, and adds them all to what is there', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.getByRole('link', { name: 'Sample Data' })).toBeVisible(); // the tabs draw after boot
  const tabs = await page.locator('.tabs a').allTextContents();
  expect(tabs.indexOf('Sample Data')).toBe(tabs.indexOf('Your data') - 1);
  await page.getByRole('link', { name: 'Sample Data' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sample data' })).toBeVisible();
  expect(await page.locator('main h3').count()).toBeGreaterThan(1);
  await expect(page.locator('.sample-card').getByText(mainText).first()).toBeVisible(); // each app's sampleView shows its sampleText
  await page.locator('.sample-jump a').last().click();
  await expect(page.locator('main h3').last()).toBeFocused();
  await page.getByRole('button', { name: 'Add all sample data' }).click();
  await expect(page.locator('.toast')).toContainText(/Added \d+ sample records/);
  await page.goto(`./#/${home}`);
  await expect(page.locator('main').getByText(mainText).first()).toBeVisible();
});
