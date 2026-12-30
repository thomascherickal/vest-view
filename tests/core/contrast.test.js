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

describe.each(THEMES.map(([id]) => id))('%s theme', (id) => {
  const t = tokens(id);
  it('gives every text colour 7:1 on every background', () => {
    for (const text of ['ink', 'muted', 'accent', 'accent2', 'good', 'warn', 'bad']) {
      for (const back of ['bg', 'surface', 'raised']) expect(ratio(t[text], t[back]), `${text} on ${back}`).toBeGreaterThanOrEqual(7);
    }
    expect(ratio(t['on-accent'], t.accent)).toBeGreaterThanOrEqual(7);
  });
  it('keeps control borders visible', () => expect(ratio(t.control, t.bg)).toBeGreaterThanOrEqual(3));
});

it('uses the exact colours asked for', () => {
  expect([tokens('dark').bg, tokens('dark').accent]).toEqual(['#000000', '#d4af37']);
  expect([tokens('light').bg, tokens('light').accent]).toEqual(['#d9d9d9', '#4d3800']);
});
