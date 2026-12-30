import { h, field, button } from '../core/dom.js';

export const DISCLAIMER = 'Estimates before tax. Not financial, tax or legal advice.';
export const disclaimer = () => h('p', { class: 'disclaimer' }, DISCLAIMER);

export const chip = (label, kind = '') => h('span', { class: `chip ${kind}`.trim() }, label);

/** The share-price control: 0% to 300% of today's price, with Reset. Redraws while you drag. */
export function priceControl(ctx, onChange) {
  const shown = h('output', { class: 'price-now' }, '100%');
  const input = h('input', { type: 'range', min: 0, max: 300, step: 5, value: 100 });
  const set = (value) => {
    shown.textContent = `${value}%`;
    onChange(Number(value));
  };
  input.addEventListener('input', () => set(input.value));
  input.addEventListener('change', () => ctx.announce(`Share price at ${input.value}% of today.`));
  const reset = button('Reset', () => {
    input.value = 100;
    set(100);
    ctx.announce('Share price back to 100% of today.');
  });
  return h('section', { class: 'card price no-print' },
    field("Share price, compared with today's", input), h('div', { class: 'row spread' }, shown, reset));
}

export const table = (caption, head, rows) =>
  h('div', { class: 'scroll-x', tabindex: '0', role: 'region', 'aria-label': caption },
    h('table', { class: 'money' },
      h('caption', null, caption),
      h('thead', null, h('tr', null, head.map((cell, i) => h(i ? 'th' : 'td', i ? { scope: 'col' } : null, cell)))),
      h('tbody', null, rows.map(([label, cells, kind]) =>
        h('tr', { class: kind }, h('th', { scope: 'row' }, label), cells.map((c) => h('td', null, c)))))));
