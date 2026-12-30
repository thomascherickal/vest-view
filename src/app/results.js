import { h } from '../core/dom.js';
import { yearRows, PARTS } from '../rules/years.js';
import { drops, laterUnits } from '../rules/insight.js';
import { format } from '../rules/money.js';
import { chart } from './chart.js';
import { chip, table } from './parts.js';
import { info } from './terms.js';

const heading = (text, term) => {
  const [open, tip] = info(term);
  return [h('div', { class: 'row spread' }, h('h2', null, text), open), tip];
};

export function results(offer, price) {
  const rows = yearRows(offer, price);
  const money = (v) => format(v, offer.currency);
  const sum = (key) => money(rows.slice(0, 4).reduce((total, r) => total + r[key], 0));
  const later = laterUnits(offer);
  const lines = PARTS.map(([key, label]) => {
    const name = key === 'bonus' && !offer.guaranteed && offer.bonus ? [label, ' ', chip('not guaranteed', 'warn')] : label;
    return [name, rows.map((r) => money(r[key]))];
  });
  lines.push(['Face total', rows.map((r) => money(r.face)), 'total'], ['Cautious total', rows.map((r) => money(r.cautious)), 'total cautious']);
  return [
    h('p', { class: 'scenario' }, `Share price at ${price}% of today's. Amounts in ${offer.currency}.`),
    h('div', { class: 'totals' },
      h('div', { class: 'card total' }, heading('Face value, 4 years', 'face'), h('p', { class: 'big' }, sum('face'))),
      h('div', { class: 'card total cautious' }, heading('Cautious value, 4 years', 'cautious'), h('p', { class: 'big' }, sum('cautious')))),
    drops(rows).map((d) => h('p', { class: 'note warn flag' }, h('strong', null, 'Watch out: '), d.text)),
    h('section', { class: 'card' }, chart(rows, offer.currency),
      h('p', { class: 'hint swipe no-print' }, 'Swipe the table sideways to see every year.'),
      table('Pay by year from your start date', ['', ...rows.map((r) => `Year ${r.year}`)], lines),
      later ? h('p', { class: 'hint' }, `${later.toLocaleString('en-US')} units vest after year 5 and are not in this table.`) : null),
  ];
}
