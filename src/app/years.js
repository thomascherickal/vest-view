import { h, fill, field, select, button } from '../core/dom.js';
import { emptyState } from '../ui/empty.js';
import { checkOffer } from '../rules/check.js';
import { results } from './results.js';
import { leaveSection } from './leave.js';
import { takeSection } from './take.js';
import { disclaimer, priceControl } from './parts.js';

export function yearsScreen(ctx, [id]) {
  const { offers } = ctx.store.data;
  if (!offers.length) {
    return [h('h1', null, 'Year by year'), emptyState(ctx, 'No offer yet', 'Add an offer to see each year.', 'Add my offer', () => ctx.go('edit/new')), disclaimer()];
  }
  const record = offers.find((o) => o.id === id) ?? offers[0];
  const { errors, offer } = checkOffer(record);
  const choose = offers.length > 1
    ? h('div', { class: 'no-print' }, field('Offer', select(record.id, offers.map((o) => [o.id, o.name || 'Untitled offer']), { onchange: (e) => ctx.go(`years/${e.target.value}`) })))
    : null;
  const head = [
    h('div', { class: 'row spread' }, h('h1', null, record.name || 'Untitled offer'), h('a', { class: 'btn no-print', href: `#/edit/${record.id}` }, 'Edit offer')),
    choose,
  ];
  if (errors.length) {
    return [...head, h('div', { class: 'note bad' }, errors.map((e) => h('p', null, e))),
      button('Fix this offer', () => ctx.go(`edit/${record.id}`), 'primary'), disclaimer()];
  }
  let price = 100;
  const out = h('div');
  const leave = leaveSection(offer, () => price);
  const draw = () => {
    fill(out, results(offer, price));
    leave.draw();
  };
  const control = offer.grants.length ? priceControl(ctx, (value) => { price = value; draw(); }) : null;
  draw();
  return [...head, control, out, leave.node, takeSection(ctx, record, offer, () => price), disclaimer()];
}
