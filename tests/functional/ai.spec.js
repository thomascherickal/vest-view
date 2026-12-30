import { test, expect } from '@playwright/test';

// Every OpenRouter request is answered here; nothing reaches the real network.
test.use({ serviceWorkers: 'block' });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST' };
const MODELS = [
  { id: 'openrouter/free', name: 'Free Models Router', pricing: { prompt: '0', completion: '0' } },
  { id: 'big/model-70b:free', name: 'Big 70B (free)', pricing: { prompt: '0', completion: '0' } },
  { id: 'cheap/paid', name: 'Cheap', pricing: { prompt: '0.000001', completion: '0.000002' } },
];
const themes = ['professional', 'dark', 'light', 'playful', 'artistic', 'techno'];
let sent;

test.beforeEach(async ({ page }) => {
  sent = [];
  await page.route('https://openrouter.ai/**', (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (request.url().endsWith('/models')) return route.fulfill({ json: { data: MODELS }, headers: CORS });
    sent.push(request.postDataJSON());
    return route.fulfill({ json: { choices: [{ message: { content: 'Say each story aloud twice a day.' } }] }, headers: CORS });
  });
});

const openPanel = async (page) => {
  const panel = page.getByRole('complementary', { name: 'AI assistant' });
  await expect(panel).toBeVisible(); // always there
  await page.getByRole('button', { name: 'AI assistant', exact: true }).click();
  await expect(panel.getByLabel('Your question')).toBeFocused();
  return panel;
};

test('sends a question from the sidebar and shows the answer', async ({ page }) => {
  await page.goto('./#/ai-settings');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'professional');
  await page.getByLabel('OpenRouter API key').fill('sk-or-v1-made-up-test-key');
  await page.getByRole('button', { name: 'Save key' }).click();
  await expect(page.locator('#ai-model')).toHaveValue('openrouter/free');
  const panel = await openPanel(page);
  await panel.getByLabel('Your question').fill('How often should I rehearse?');
  await panel.getByRole('button', { name: 'Send' }).click();
  await expect(panel.getByRole('log')).toContainText('Say each story aloud twice a day.');
  expect(sent[0].model).toBe('openrouter/free');
  expect(sent[0].messages.at(-1)).toEqual({ role: 'user', content: 'How often should I rehearse?' });
  expect(JSON.stringify(sent)).not.toContain('sk-or-v1-made-up-test-key');
  await page.keyboard.press('Escape');
  await expect(panel).toBeVisible();
});

test('the question drop-down works on a phone, with no sideways scroll in any theme', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/');
  for (const theme of themes) {
    await page.locator('#theme').selectOption(theme);
    const panel = await openPanel(page);
    await panel.getByRole('button', { name: 'Sample questions' }).click();
    const list = panel.getByRole('listbox', { name: 'Sample questions' });
    await expect(list.getByRole('option')).toHaveCount(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), theme).toBeLessThanOrEqual(360);
    const small = await page.evaluate(() => [...document.querySelectorAll('#ai-panel button, #ai-panel select, #ai-panel textarea, #ai-panel [role=option]')]
      .filter((el) => el.offsetParent !== null).filter((el) => el.offsetWidth < 44 || el.offsetHeight < 44).map((el) => el.textContent));
    expect(small, theme).toEqual([]);
    await list.getByRole('option').nth(1).click();
    await expect(panel.getByLabel('Your question')).not.toHaveValue('');
    await expect(list).toBeHidden();
    await panel.getByRole('button', { name: 'Sample questions' }).click();
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
    await expect(panel).toBeVisible();
  }
});

test('explains being offline from the built-in rules', async ({ page, context }) => {
  await page.goto('./#/');
  const panel = await openPanel(page);
  await context.setOffline(true);
  await panel.getByLabel('Your question').fill('Hello?');
  await panel.getByRole('button', { name: 'Send' }).click();
  await expect(panel.getByRole('log')).toContainText('needs an internet connection');
  await panel.getByRole('button', { name: 'Explain the error' }).click();
  await expect(panel.getByRole('log')).toContainText('No connection');
});

test('stays docked beside the page on wide screens and after it on narrow ones, in every theme, and never prints', async ({ page }) => {
  await page.goto('./#/');
  for (const [width, theme] of [[1280, 'professional'], [1000, 'light'], [1024, 'professional'], [820, 'playful'], [360, 'techno']]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator('#theme').selectOption(theme);
    const box = (s) => page.locator(s).evaluate((el) => el.getBoundingClientRect().toJSON());
    const [panel, main, foot] = [await box('#ai-panel'), await box('main'), await box('.foot')];
    if (width >= 1000) expect(Math.max(main.right, foot.right), `${theme} ${width}`).toBeLessThanOrEqual(panel.left + 1);
    else expect([main.bottom <= panel.top + 1, panel.bottom <= foot.top + 1], `${theme} ${width}`).toEqual([true, true]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${theme} ${width}`).toBeLessThanOrEqual(width);
  }
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#ai-panel')).toBeHidden();
});
