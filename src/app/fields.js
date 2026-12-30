import { h, field, select } from '../core/dom.js';
import { info } from './terms.js';

/** A labelled field with its "i" button when the term needs explaining. */
export function labelled(label, control, term, hint) {
  const wrap = field(label, control, hint);
  if (term) wrap.append(...info(term));
  if (term) wrap.classList.add('with-info');
  return wrap;
}

/** A text box bound to one key of a record. `numeric` asks phones for a number pad. */
export const bound = (record, key, touch, { numeric = true, ...props } = {}) =>
  h('input', {
    name: key, value: record[key], autocomplete: 'off', inputmode: numeric ? 'decimal' : null, ...props,
    oninput: (e) => { record[key] = e.target.value; touch(); },
  });

export const picker = (record, key, options, touch, after = () => {}) =>
  select(record[key], options, { name: key, onchange: (e) => { record[key] = key === 'signOnYear' ? Number(e.target.value) : e.target.value; after(); touch(); } });

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'CHF', 'JPY', 'CNY', 'SGD', 'AED', 'SEK', 'NZD', 'BRL', 'ZAR'];

export function basics(draft, touch) {
  const all = [...CURRENCIES, ...Intl.supportedValuesOf('currency').filter((c) => !CURRENCIES.includes(c))];
  return h('fieldset', { class: 'card' }, h('legend', null, 'The basics'),
    h('div', { class: 'pairs' },
      labelled('Offer name', bound(draft, 'name', touch, { numeric: false, placeholder: 'Company or role' })),
      labelled('Currency', picker(draft, 'currency', all, touch)),
      labelled('Start date', bound(draft, 'start', touch, { numeric: false, type: 'date' })),
      labelled('Base salary a year', bound(draft, 'base', touch), 'base'),
      labelled('Yearly raise, percent', bound(draft, 'raise', touch), 'raise'),
      labelled('Benefits a year', bound(draft, 'benefits', touch), 'benefits')));
}

export function extras(draft, touch) {
  const promise = h('input', { type: 'checkbox', checked: draft.guaranteed, onchange: (e) => { draft.guaranteed = e.target.checked; touch(); } });
  return h('fieldset', { class: 'card' }, h('legend', null, 'Bonus and sign-on'),
    h('div', { class: 'pairs' },
      labelled('Bonus is a', picker(draft, 'bonusKind', [['percent', 'Percent of base'], ['fixed', 'Fixed amount']], touch), 'bonus'),
      labelled('Bonus percent or amount', bound(draft, 'bonus', touch)),
      h('div', { class: 'field with-info' }, h('label', { class: 'check' }, promise, 'Bonus is guaranteed'), info('guaranteed')),
      labelled('Sign-on bonus', bound(draft, 'signOn', touch), 'signOn'),
      labelled('Paid in', picker(draft, 'signOnYear', [1, 2, 3, 4, 5].map((n) => [n, `Year ${n}`]), touch)),
      labelled('Clawback note, optional', bound(draft, 'clawback', touch, { numeric: false }), 'clawback')));
}
