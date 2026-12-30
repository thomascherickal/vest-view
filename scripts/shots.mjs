// Takes the two store screenshots (first mode, sample data) and saves them as WebP.
import { mkdir, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { chromium } from '@playwright/test';
import { serve, PORT } from './serve.mjs';

const url = `http://localhost:${PORT + 1000}/${basename(process.cwd())}/`;
const server = serve(PORT + 1000);
const browser = await chromium.launch({ channel: 'chrome' });
await mkdir('docs/screenshots', { recursive: true });
try {
  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
    await page.goto(`${url}#/`);
    await page.getByRole('button', { name: 'Try sample data' }).click();
    await page.getByRole('button', { name: 'Remove sample data' }).waitFor();
    await page.evaluate(() => scrollTo(0, 0));
    const png = (await page.screenshot()).toString('base64');
    const blank = await browser.newPage();
    const webp = await blank.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL('image/webp', 0.86).split(',')[1];
    }, png);
    await writeFile(`docs/screenshots/${name}.webp`, Buffer.from(webp, 'base64'));
  }
} finally {
  await browser.close();
  server.close();
}
