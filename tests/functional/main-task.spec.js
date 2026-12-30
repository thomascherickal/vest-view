import { test, expect } from '@playwright/test';

/** Presses Tab until the control with this name has focus. */
async function tabTo(page, locator) {
  for (let i = 0; i < 90; i += 1) {
    if (await locator.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('not reachable by keyboard');
}

const type = async (page, name, text) => {
  await tabTo(page, page.getByRole('textbox', { name, exact: true }));
  await page.keyboard.press('Control+A');
  await page.keyboard.type(text);
};

test('types in Offer A and reads the years using only the keyboard', async ({ page }) => {
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] }, headers: { 'access-control-allow-origin': '*' } })); // tabbing may pass the assistant
  await page.clock.install({ time: new Date(2027, 0, 15, 9, 0, 0) });
  await page.goto('./#/');
  await tabTo(page, page.getByRole('button', { name: 'Add my offer' }));
  await page.keyboard.press('Enter');
  await type(page, 'Offer name', 'Offer A');
  await type(page, 'Base salary a year', '100000');
  await type(page, 'Yearly raise, percent', '3');
  await type(page, 'Bonus percent or amount', '10');
  await type(page, 'Sign-on bonus', '20000');
  await tabTo(page, page.getByRole('button', { name: 'Add RSUs' }));
  await page.keyboard.press('Enter');
  await page.keyboard.type('4800');
  await type(page, 'Price per unit', '10.00');
  await expect(page.getByText('This offer is complete.')).toBeVisible();
  await tabTo(page, page.getByRole('button', { name: 'See the years' }));
  await page.keyboard.press('Enter');
  const row = (name) => page.getByRole('row', { name: new RegExp(`^${name}`) });
  await expect(row('Face total')).toContainText('142,000.00125,300.00128,699.00132,199.97');
  await expect(row('Cautious total')).toContainText('136,000.00');
  await expect(page.getByText('Year 2 drops 11.8%, mainly because the sign-on bonus was paid only once.')).toBeVisible();
  await expect(page.getByText('You would keep NOTHING: 0 of 4,800 units.')).toBeVisible();
  await tabTo(page, page.getByLabel('Months you have worked'));
  await page.keyboard.press('ArrowUp');
  await expect(page.getByText('You keep 1,200 units')).toBeVisible();
});
