import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { appName, screens as appScreens, sampleText, home } from './app.fixture.js';

const themes = ['dark', 'light', 'playful', 'professional', 'artistic', 'techno'];
const screens = [...appScreens, 'ai-settings', 'explain', 'sample-data'];
test.beforeEach(({ page }) => page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] }, headers: { 'access-control-allow-origin': '*' } }))); // never the real network
const open = async (page, hash = home) => page.goto(`./#/${hash}`);
const sample = async (page) => {
  await open(page);
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await expect(page.getByRole('button', { name: 'Remove sample data' })).toBeVisible();
};

test('loads once, goes offline, reloads and still works', async ({ page, context }, info) => {
  const outside = [];
  page.on('request', (r) => { if (!r.url().startsWith(new URL('/', info.project.use.baseURL).href) && !r.url().startsWith('data:')) outside.push(r.url()); });
  await sample(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(sampleText).first()).toBeVisible();
  for (const hash of screens) {
    await open(page, hash);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
  }
  expect(outside).toEqual([]);
});

test('has no sideways scroll at 360 pixels, in every theme', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setViewportSize({ width: 360, height: 740 });
  await sample(page);
  for (const theme of themes) {
    await page.locator('#theme').selectOption(theme);
    for (const hash of screens) {
      await open(page, hash);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${theme} ${hash}`).toBeLessThanOrEqual(360);
    }
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'techno');
  const colour = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', colour);
  expect(errors).toEqual([]);
});

test('every control is at least 44 by 44 pixels, in every theme', async ({ page }) => {
  test.slow();
  await sample(page);
  for (const theme of themes) {
    await page.locator('#theme').selectOption(theme);
    for (const hash of screens) {
      await open(page, hash);
      const small = await page.evaluate(() => [...document.querySelectorAll('button, .btn, select, textarea, input:not([type=checkbox]):not([type=radio]), label.check, .tabs a, summary, .foot a')]
        .filter((el) => el.offsetParent !== null)
        .map((el) => [el.tagName, el.textContent.slice(0, 30), el.offsetWidth, el.offsetHeight])
        .filter(([, , w, h]) => w < 44 || h < 44));
      expect(small, `${theme} ${hash}`).toEqual([]);
    }
  }
});

test('exports, deletes everything, imports and gets the same data back', async ({ page }, info) => {
  await sample(page);
  await open(page, 'data');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export my data' }).click()]);
  const file = info.outputPath('backup.json');
  await download.saveAs(file);
  const before = JSON.parse(await readFile(file, 'utf8'));
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete all my data' }).click();
  await expect(page.getByRole('button', { name: 'Try sample data' })).toBeVisible();
  await open(page, 'data');
  await page.getByLabel('Backup file').setInputFiles(file);
  await page.getByRole('button', { name: 'Replace' }).click();
  await expect(page.locator('.banners').getByRole('button', { name: 'Remove sample data' })).toBeVisible();
  await open(page, 'data');
  const [again] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export my data' }).click()]);
  const second = info.outputPath('again.json');
  await again.saveAs(second);
  expect(JSON.parse(await readFile(second, 'utf8')).data).toEqual(before.data);
});

test('has an installable manifest', async ({ page, request }) => {
  await open(page);
  const manifest = await (await request.get('./manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ name: appName, start_url: './', scope: './', display: 'standalone' });
  expect(manifest.categories[0]).toBe('Career');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  const session = await page.context().newCDPSession(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const { errors } = await session.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
  // A test profile is incognito-like; that is the only acceptable reason.
  expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito')).toEqual([]);
});
