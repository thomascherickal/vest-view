import { h, fill, field, button } from '../core/dom.js';
import { download, dateStamp } from '../core/files.js';
import { QUESTIONS, unanswered } from '../rules/questions.js';
import { yearRows } from '../rules/years.js';
import { yearCsv } from '../rules/csv.js';
import { autosaver } from '../ui/autosave.js';

/** Print, CSV and the book's questions you have not answered yet. */
export function takeSection(ctx, record, offer, price) {
  const answers = { ...record.answers };
  const open = h('div', { 'aria-live': 'polite' });
  const show = () => {
    const left = unanswered({ ...record, answers });
    fill(open, left.length
      ? [h('p', { class: 'warn' }, `${left.length} still to ask:`), h('ul', null, left.map(([, q]) => h('li', null, q)))]
      : h('p', { class: 'good' }, 'You have an answer to every question.'));
  };
  const auto = autosaver(ctx, () => ctx.store.update((d) => {
    const found = d.offers.find((o) => o.id === record.id);
    if (found) Object.assign(found, { answers: { ...answers }, updatedAt: ctx.now() });
  }));
  const inputs = QUESTIONS.map(([key, question]) => field(question, h('input', {
    value: answers[key], autocomplete: 'off',
    oninput: (e) => { answers[key] = e.target.value; show(); auto.touch(); },
  })));
  show();
  const csv = () => download(`vest-view-${dateStamp(ctx.now())}.csv`, yearCsv(record, yearRows(offer, price()), price()), 'text/csv');
  return h('section', { class: 'card' }, h('h2', null, 'Take it with you'),
    h('div', { class: 'row no-print' }, button('Print or save as PDF', () => ctx.win.print(), 'primary'), button('Export CSV', csv)),
    h('h3', null, 'Questions from the book'), open,
    h('details', { class: 'answers no-print' }, h('summary', { class: 'btn' }, 'Write down the answers'), inputs));
}
