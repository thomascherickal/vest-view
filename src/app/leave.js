import { h, fill, field } from '../core/dom.js';
import { leaveAt } from '../rules/insight.js';
import { addMonths, pretty } from '../rules/dates.js';
import { format } from '../rules/money.js';

const count = (n) => n.toLocaleString('en-US');

function outcome(offer, item, month, index) {
  const { grant, vested, lost, kept, gone, beforeCliff, next } = item;
  const money = (v) => format(v, offer.currency);
  const name = `Grant ${index + 1}, ${grant.type === 'options' ? 'options' : 'RSUs'}`;
  const when = next ? `Stay ${next.month - month} more ${next.month - month === 1 ? 'month' : 'months'}, until ${pretty(addMonths(offer.start, next.month))}, and ${count(next.units)} more units vest.` : 'Everything in this grant has vested.';
  return h('div', { class: `outcome ${beforeCliff ? 'before-cliff' : ''}` },
    h('h3', null, name),
    beforeCliff ? h('p', { class: 'alarm' }, `You would keep NOTHING: 0 of ${count(grant.units)} units. You are before the cliff.`) : null,
    h('p', { class: 'good' }, `You keep ${count(vested)} units, worth ${money(kept.face)} (cautious ${money(kept.cautious)}).`),
    h('p', { class: 'bad' }, `You lose ${count(lost)} units, worth ${money(gone.face)} (cautious ${money(gone.cautious)}).`),
    h('p', null, when));
}

/** Pick a month and see what you keep and what you lose. */
export function leaveSection(offer, price) {
  const out = h('div', { 'aria-live': 'polite' });
  const input = h('input', { type: 'number', min: 0, max: 600, step: 1, value: 11, inputmode: 'numeric' });
  const slider = h('input', { type: 'range', min: 0, max: 60, step: 1, value: 11, 'aria-label': 'Months worked, slider' });
  let month = 11;
  const draw = () => {
    fill(out,
      h('p', { class: 'lead' }, `Leaving after ${month} full ${month === 1 ? 'month' : 'months'}, on ${pretty(addMonths(offer.start, month))}.`),
      leaveAt(offer, month, price()).map((item, i) => outcome(offer, item, month, i)),
      offer.clawback ? h('p', { class: 'note warn' }, 'Clawback: ', offer.clawback) : null);
  };
  const set = (value, other) => {
    month = Math.min(600, Math.max(0, Math.floor(Number(value)) || 0));
    other.value = month;
    draw();
  };
  input.addEventListener('input', () => set(input.value, slider));
  slider.addEventListener('input', () => set(slider.value, input));
  const node = offer.grants.length
    ? h('section', { class: 'card leave' }, h('h2', null, 'Leave early'),
      h('div', { class: 'no-print' }, field('Months you have worked', input), slider), out)
    : null;
  return { node, draw };
}
