/**
 * The model picker, at the top of the sidebar and in AI settings, both bound to the same setting. Free models first,
 * most capable first, then (unless "Only show free models" is on) paid ones, cheapest first. Both draw the saved list.
 * A `lazy` picker asks OpenRouter only when `ensure()` is called, and again on later calls until a list has loaded.
 */
import { h, fill, field, button } from '../core/dom.js';
import { ROUTER, label } from './rank.js';
import { looksFree } from './fallback.js';

export const PAID_WARNING = 'This is a paid model: every message uses your OpenRouter credits.';

export function modelPicker(ctx, id, { lazy = false } = {}) {
  const { ai } = ctx;
  const select = h('select', { id, class: 'ai-model', onchange: (e) => ai.save({ model: e.target.value }) });
  const warning = h('p', { class: 'note warn' }, PAID_WARNING);
  const status = h('p', { class: 'hint', 'aria-live': 'polite' });
  let loaded = false;
  let pending = null; // one request at a time, however often focus moves

  const draw = () => {
    const { model, freeOnly } = ai.settings();
    const known = ai.saved.get('models', null)?.list ?? { free: [], paid: [] };
    const free = [{ id: ROUTER, free: true }, ...known.free.filter((m) => m.id !== ROUTER)];
    const paid = freeOnly ? [] : known.paid;
    const option = (m) => h('option', { value: m.id }, label(m));
    fill(select,
      h('optgroup', { label: 'Free models, most capable first' }, free.map(option)),
      paid.length && h('optgroup', { label: 'Paid models, cheapest first' }, paid.map(option)),
      [...free, ...paid].some((m) => m.id === model) ? null : h('option', { value: model }, model));
    select.value = model;
    warning.hidden = looksFree(model);
  };
  const load = async (force) => {
    if (!ai.online()) {
      status.textContent = 'The list of models needs an internet connection. The saved choice still applies.';
      return;
    }
    status.textContent = 'Loading the models from OpenRouter...';
    try {
      const list = await ai.models(force);
      loaded = true;
      status.textContent = `${list.free.length} free and ${list.paid.length} paid models, from OpenRouter.`;
    } catch (error) {
      status.textContent = error.message;
    }
    draw();
  };

  draw();
  if (!lazy) load(false); // no request while the saved list is fresh
  const off = ai.subscribe(draw);
  const el = h('div', { class: 'ai-picker' },
    field('Model', select, 'Free models cost nothing. Not sure? Keep "Pick for me".'),
    warning,
    h('div', { class: 'row' }, button('Refresh', () => load(true)), status));
  return { el, off, ensure: () => loaded || (pending ??= load(false).finally(() => { pending = null; })) };
}
