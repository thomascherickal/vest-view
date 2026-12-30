import { h } from '../core/dom.js';
import { PARTS } from '../rules/years.js';
import { format } from '../rules/money.js';

const SHORT = { base: 'B', bonus: 'Bo', signOn: 'S', equity: 'E', benefits: 'Be' };
const svg = (tag, attrs, ...children) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children);
  return el;
};

/** One stacked bar per year. A short line marks the cautious total. The table holds the exact figures. */
export function chart(rows, currency) {
  const top = Math.max(1, ...rows.map((r) => r.face));
  const height = 150;
  const picture = svg('svg', { viewBox: `0 0 300 ${height + 18}`, class: 'bars', role: 'img', 'aria-label': `Total pay by year. ${rows.map((r) => `Year ${r.year}: ${format(r.face, currency)}`).join('. ')}.` });
  rows.forEach((row, i) => {
    let y = height;
    const mark = height - (row.cautious / top) * height;
    const x = i * 60 + 10;
    for (const [key] of PARTS) {
      const size = (row[key] / top) * height;
      if (!size) continue;
      y -= size;
      picture.append(svg('rect', { x, y, width: 40, height: size, class: `part-${key}` }));
      // No letter where the cautious line would cross it.
      if (size > 13 && Math.abs(mark - (y + size / 2)) > 8) picture.append(svg('text', { x: x + 20, y: y + size / 2 + 4, class: 'in-bar' }, SHORT[key]));
    }
    picture.append(svg('line', { x1: x - 4, x2: x + 44, y1: mark, y2: mark, class: 'cautious-mark' }),
      svg('text', { x: x + 20, y: height + 14, class: 'axis' }, `Year ${row.year}`));
  });
  return h('figure', { class: 'chart' }, picture,
    h('figcaption', { class: 'legend' },
      PARTS.map(([key, label]) => h('span', null, h('i', { class: `key part-${key}` }), `${SHORT[key]}: ${label}`)),
      h('span', null, h('i', { class: 'key mark' }), 'Line: cautious total')));
}
