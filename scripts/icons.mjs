// Draws the PNG icons from icons/icon.svg (a glass tile in the RECRUITED Automations style) with the installed Chrome.
// Run: npm run icons. The maskable and Apple icons fill the square with the tile's colours and keep the art in the safe zone.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const svg = await readFile('icons/icon.svg', 'utf8');
const [top, bottom] = [...svg.matchAll(/stop-color="(#[0-9a-f]{6})"/gi)].slice(0, 2).map((m) => m[1]);
const ICONS = [['icon-192', 192, 1, false], ['icon-512', 512, 1, false], ['icon-maskable-512', 512, 0.8, true], ['apple-touch-icon', 180, 1.04, true]];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const [name, size, scale, filled] of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  const fill = filled ? `background:linear-gradient(170deg,${top},${bottom})` : 'background:transparent';
  await page.setContent(`<style>html,body{margin:0}div{width:${size}px;height:${size}px;${fill};display:grid;place-items:center}svg{width:${size * scale}px;height:${size * scale}px}</style><div>${svg}</div>`);
  await writeFile(`icons/${name}.png`, await page.screenshot({ omitBackground: !filled }));
}
await browser.close();
