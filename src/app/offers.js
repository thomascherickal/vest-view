import { h } from '../core/dom.js';
import { emptyState } from '../ui/empty.js';
import { checkOffer } from '../rules/check.js';
import { yearRows } from '../rules/years.js';
import { drops } from '../rules/insight.js';
import { format } from '../rules/money.js';
import { chart } from './chart.js';
import { chip, disclaimer } from './parts.js';

const figure = (label, value) => h('div', { class: 'figure' }, h('dt', null, label), h('dd', null, value));

function card(record) {
  const { errors, offer } = checkOffer(record);
  const title = h('h2', null, record.name || 'Untitled offer');
  const links = (first) => h('div', { class: 'row' },
    first, h('a', { class: 'btn', href: `#/edit/${record.id}` }, 'Edit'));
  if (errors.length) {
    return h('article', { class: 'card offer' }, title, h('p', { class: 'note warn' }, 'Needs fixing: ', errors[0]), links(null));
  }
  const rows = yearRows(offer);
  const four = (key) => format(rows.slice(0, 4).reduce((sum, r) => sum + r[key], 0), record.currency);
  return h('article', { class: 'card offer' },
    h('div', { class: 'row spread' }, title, chip(record.currency)),
    chart(rows, record.currency, { small: true }),
    h('dl', { class: 'figures' },
      figure('Year 1', format(rows[0].face, record.currency)),
      figure('4 years, face', four('face')),
      figure('4 years, cautious', four('cautious'))),
    drops(rows).map((d) => h('p', { class: 'note warn' }, d.text)),
    links(h('a', { class: 'btn primary', href: `#/years/${record.id}` }, 'See the years')));
}

export function offersScreen(ctx) {
  const { offers } = ctx.store.data;
  if (!offers.length) {
    return [h('h1', null, 'Your offers'),
      emptyState(ctx, 'What does your offer really pay?', 'Type it in once, about five minutes. You will see which year is strong, which year drops and how much is only a promise.', 'Add my offer', () => ctx.go('edit/new')),
      disclaimer()];
  }
  return [
    h('div', { class: 'row spread' }, h('h1', null, 'Your offers'), h('a', { class: 'btn primary', href: '#/edit/new' }, 'New offer')),
    h('div', { class: 'grid' }, offers.map(card)),
    disclaimer(),
  ];
}
