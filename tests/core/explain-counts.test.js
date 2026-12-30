import { describe, it, expect, vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { toyExplain } from './toy.js';

const win = () => Object.assign(new EventTarget(), { location: { hash: '#/explain' }, navigator: { userAgent: 'x' }, localStorage, document, print: vi.fn() });
const line = () => [...document.querySelectorAll('main .lead')].map((p) => p.textContent).find((t) => t.startsWith('A preview'));

describe('the preview count line', () => {
  it('counts the first collection the sample fills', async () => {
    const app = { ...toyExplain, slug: 'count-a', sample: (now) => ({ notes: toyExplain.sample(now).notes }) };
    await boot(app, { win: win() });
    expect(line()).toMatch(/^A preview with \d+ of the \d+ sample notes\./);
  });
  it('says nought of nought when the sample is empty', async () => {
    const app = { ...toyExplain, slug: 'count-b', sample: () => ({}) };
    await boot(app, { win: win() });
    expect(line()).toContain('A preview with 0 of the 0 sample');
  });
});
