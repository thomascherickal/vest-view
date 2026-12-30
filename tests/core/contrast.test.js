import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { THEMES } from '../../src/core/theme.js';

const css = readFileSync('styles/themes.css', 'utf8');
const tokens = (id) => {
  const block = css.match(new RegExp(`\\[data-theme='${id}'\\] \\{([^}]*)\\}`))[1];
  return Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
};
const light = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const mid = (a, b) => `#${[1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('')}`;
/** A gradient's own stops and the colour half way between each pair. */
const stops = (...colours) => colours.flatMap((c, i) => colours.slice(i).map((d) => mid(c, d)));
const ids = THEMES.map(([id]) => id);

describe.each(ids)('%s theme', (id) => {
  const t = tokens(id);
  it('gives every text colour 7:1 on every page and card colour', () => {
    const backs = [...stops(t.bg, t.bg2, t.bg3), t.pat, ...stops(t.surface, t.surface2), t.raised];
    for (const text of ['ink', 'muted', 'accent', 'accent2', 'good', 'warn', 'bad']) {
      for (const back of backs) expect(ratio(t[text], back), `${text} on ${back}`).toBeGreaterThanOrEqual(7);
    }
  });
  it('gives buttons and the header band 7:1 along their whole gradient', () => {
    for (const back of stops(t.btn, t.btn2)) expect(ratio(t['on-accent'], back), back).toBeGreaterThanOrEqual(7);
    for (const back of stops(t.band, t.band2, t.band3)) expect(ratio(t['on-band'], back), back).toBeGreaterThanOrEqual(7);
  });
  it('keeps control borders visible', () => expect(ratio(t.control, t.bg)).toBeGreaterThanOrEqual(3));
  it('has a coloured page, never plain black or grey', () => {
    const channels = [1, 3, 5].map((i) => parseInt(t.bg.slice(i, i + 2), 16));
    expect(Math.max(...channels) - Math.min(...channels)).toBeGreaterThanOrEqual(4);
  });
});

it('gives all six themes their own page, button and accent colours', () => {
  for (const name of ['bg', 'btn', 'accent']) expect(new Set(ids.map((id) => tokens(id)[name])).size, name).toBe(6);
});

it('colours the AI assistant only with text and card tokens that are checked above', () => {
  const ai = readFileSync('styles/ai.css', 'utf8');
  expect(ai).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  for (const [, token] of ai.matchAll(/(?:^|[ ;{])color: var\(--([\w-]+)\)/g)) expect(['ink', 'muted', 'accent', 'warn', 'bad']).toContain(token);
  for (const [, token] of ai.matchAll(/background: var\(--([\w-]+)\)/g)) expect(['surface', 'surface2', 'raised']).toContain(token);
});
