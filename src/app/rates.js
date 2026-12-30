import { h, fill, field } from '../core/dom.js';
import { dec } from '../rules/money.js';
import { rateId } from '../rules/compare.js';
import { pretty } from '../rules/dates.js';
import { dateStamp } from '../core/files.js';
import { autosaver } from '../ui/autosave.js';
import { info } from './terms.js';

/** One typed exchange rate per foreign currency, shown with the date it was typed. */
export function ratesPanel(ctx, offers, target, onChange) {
  const foreign = [...new Set(offers.map((o) => o.currency))].filter((c) => c !== target);
  if (!foreign.length) return null;
  const rows = foreign.map((from) => {
    const id = rateId(from, target);
    const stored = () => ctx.store.data.rates.find((r) => r.id === id);
    const note = h('p', { class: 'hint', 'aria-live': 'polite' });
    const describe = (text) => {
      const saved = stored();
      if (text && !dec(text)) note.textContent = 'Type a number above zero, with a dot for decimals.';
      else note.textContent = saved ? `1 ${from} = ${saved.rate} ${target}, entered ${pretty(dateStamp(saved.on))}.` : 'No rate yet.';
    };
    let typed = stored()?.rate ?? '';
    const auto = autosaver(ctx, () => ctx.store.update((d) => {
      d.rates = d.rates.filter((r) => r.id !== id);
      if (dec(typed)) d.rates.push({ id, from, to: target, rate: typed.trim(), on: ctx.now(), updatedAt: ctx.now() });
    }).then(() => { describe(typed); onChange(); }), 600);
    describe(typed);
    return h('div', null, field(`1 ${from} in ${target}`, h('input', {
      value: typed, inputmode: 'decimal', autocomplete: 'off',
      oninput: (e) => { typed = e.target.value; auto.touch(); },
    })), note);
  });
  return fill(h('section', { class: 'card' }), h('h2', null, 'Exchange rate'), info('rate'), rows);
}
