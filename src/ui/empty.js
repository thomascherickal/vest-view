import { h, button } from '../core/dom.js';
import { toggleSample } from './sample-data.js';

export const loadSample = (ctx) => toggleSample(ctx, 'add').then(ctx.rerender);

/** The first-visit card: what to do, one main action and the sample data button. */
export const emptyState = (ctx, title, text, action, onAction) =>
  h('section', { class: 'card empty' },
    h('h2', null, title),
    h('p', null, text),
    h('div', { class: 'row' }, button(action, onAction, 'primary'), button('Try sample data', () => loadSample(ctx))));
