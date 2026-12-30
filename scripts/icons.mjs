// Draws the PNG icons from icons/glyph.svg with the installed Chrome. Run: npm run icons
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const glyph = await readFile('icons/glyph.svg', 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
// The maskable artwork stays inside the central 80% safe circle.
const ICONS = [['icon-192', 192, 0.72, 22], ['icon-512', 512, 0.72, 22], ['icon-maskable-512', 512, 0.54, 0], ['apple-touch-icon', 180, 0.7, 0]];
for (const [name, size, scale, radius] of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px;background:linear-gradient(135deg,#002619,#033b1f,#68d36f);border-radius:${radius}%;display:grid;place-items:center}svg{width:${size * scale}px;height:${size * scale}px}</style><div>${glyph}</div>`);
  await writeFile(`icons/${name}.png`, await page.screenshot({ omitBackground: true }));
}
await browser.close();
