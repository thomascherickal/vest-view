import { h, fill } from '../core/dom.js';
import { emptyState } from '../ui/empty.js';
import { checkOffer } from '../rules/check.js';
import { compare, verdict } from '../rules/compare.js';
import { format } from '../rules/money.js';
import { ratesPanel } from './rates.js';
import { disclaimer, priceControl, table } from './parts.js';

const MAX = 4;

function sides(list, currency, key, caption) {
  const money = (v) => format(v, currency);
  const rows = [1, 2, 3, 4, 5].map((n) => [`Year ${n}`, list.map((o) => money(o[key].years[n - 1]))]);
  rows.push(['4-year total', list.map((o) => money(o[key].total)), 'total'], ['Yearly average', list.map((o) => money(o[key].average)), 'total']);
  return table(`${caption}, in ${currency}`, ['', ...list.map((o) => o.name || 'Untitled offer')], rows);
}

export function compareScreen(ctx) {
  const usable = ctx.store.data.offers.map((o) => ({ record: o, ...checkOffer(o) })).filter((o) => !o.errors.length);
  if (usable.length < 2) {
    return [h('h1', null, 'Compare offers'),
      ctx.store.data.offers.length
        ? h('section', { class: 'card empty' }, h('p', null, 'You need two complete offers to compare.'), h('a', { class: 'btn primary', href: '#/edit/new' }, 'Add another offer'))
        : emptyState(ctx, 'Nothing to compare yet', 'Add two offers to see them side by side.', 'Add my offer', () => ctx.go('edit/new')),
      disclaimer()];
  }
  const chosen = new Set(usable.slice(0, MAX).map((o) => o.record.id));
  let price = 100;
  const out = h('div');
  const rates = h('div');
  const picked = () => usable.filter((o) => chosen.has(o.record.id)).map((o) => o.offer);
  const draw = () => {
    const offers = picked();
    if (offers.length < 2) return fill(out, h('p', { class: 'note warn' }, 'Choose at least two offers.'));
    const target = offers[0].currency;
    const { missing, list } = compare(offers, target, ctx.store.data.rates, price);
    if (missing.length) return fill(out, h('p', { class: 'note warn' }, `Type a rate for ${missing.join(' and ')} to compare. Mixed currencies are never added up without one.`));
    return fill(out,
      h('p', { class: 'verdict' }, verdict(list)),
      h('section', { class: 'card' }, sides(list, target, 'face', 'Face value')),
      h('section', { class: 'card' }, sides(list, target, 'cautious', 'Cautious value')));
  };
  const redraw = () => {
    const offers = picked();
    fill(rates, offers.length < 2 ? null : ratesPanel(ctx, offers, offers[0].currency, draw));
    draw();
  };
  const boxes = usable.map(({ record }) => h('label', { class: 'check' }, h('input', {
    type: 'checkbox', checked: chosen.has(record.id),
    onchange: (e) => {
      if (e.target.checked && chosen.size === MAX) {
        e.target.checked = false;
        ctx.toast('Up to four offers at a time.');
        return;
      }
      if (e.target.checked) chosen.add(record.id);
      else chosen.delete(record.id);
      redraw();
    },
  }), record.name || 'Untitled offer'));
  redraw();
  return [h('h1', null, 'Compare offers'),
    h('fieldset', { class: 'card no-print' }, h('legend', null, 'Up to four offers'), h('div', { class: 'row' }, boxes)),
    priceControl(ctx, (value) => { price = value; draw(); }),
    rates, out, disclaimer()];
}
