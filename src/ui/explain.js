/**
 * The Explanation pane, shared by every app that has an `explain` field in src/app/app.js:
 *   explain: { what: 'One paragraph.', steps: ['Five', 'short', 'steps'], preview: '' }
 * `preview` is a route path ('' = the main screen). It is drawn read-only with a fifth of the sample data.
 */
import { h, button } from '../core/dom.js';
import { freshDoc } from '../core/schema.js';
import { toggleSample } from './sample-data.js';

/**
 * The first fifth (rounded up) of each sample collection. Records whose `<name>Id` field points at a record left out
 * are skipped, so a practice run never shows without its story. ponytail: only `...Id` fields count as links, and a
 * parent collection must come before its children in `collections`.
 */
export function sampleSlice(app, now) {
  const full = app.sample(now);
  const doc = freshDoc(app);
  const dropped = new Set();
  for (const [name, records] of Object.entries(full)) {
    const fits = records.filter((r) => !Object.entries(r).some(([key, v]) => key.endsWith('Id') && dropped.has(v)));
    doc[name] = fits.slice(0, Math.ceil(records.length / 5));
    for (const r of records) if (!doc[name].includes(r)) dropped.add(r.id);
  }
  app.repair?.(doc);
  return { doc, full };
}

const noop = () => {};
const later = async () => {};

/** The real context, with a store that never saves and no navigation, toasts or banners. */
function previewCtx(ctx, data) {
  const store = { data, blocked: false, update: later, markExported: later, refresh: later, subscribe: () => noop };
  const shell = { ...ctx.shell, banner: noop, announce: noop };
  return { ...ctx, store, shell, go: noop, rerender: noop, toast: noop, announce: noop };
}

function preview(ctx, path, params, data) {
  const route = ctx.app.routes.find((r) => r.path === path) ?? ctx.app.routes[0];
  try {
    return route.render(previewCtx(ctx, data), params);
  } catch {
    return h('p', { class: 'lead' }, 'The preview could not be drawn here. Try the app with sample data to see it.');
  }
}

export function explainScreen(ctx) {
  const { app, store } = ctx;
  const [path, ...params] = app.explain.preview.split('/');
  const { doc, full } = sampleSlice(app, ctx.now());
  const main = Object.keys(app.collections).find((name) => full[name]?.length) ?? Object.keys(app.collections)[0]; // the first one the sample fills
  const label = app.labels?.[main] ?? main;
  const first = app.routes.find((r) => r.label);
  const hasData = Object.keys(app.collections).some((name) => store.data[name].length);
  const actions = hasData
    ? [button(`Open ${first.label}`, () => ctx.go(first.path), 'primary')]
    : [button('Try it with sample data', () => toggleSample(ctx, 'add').then(() => ctx.go(app.explain.preview)), 'primary'),
      button('Start with my own data', () => ctx.go(''))];
  return [
    h('h1', null, `What ${app.name} does`),
    h('section', { class: 'card explain' },
      h('p', { class: 'explain-what' }, app.explain.what),
      h('h2', null, 'How to use it'),
      h('ol', { class: 'explain-steps' }, app.explain.steps.map((step) => h('li', null, step)))),
    h('h2', null, 'See it with sample data'),
    h('p', { class: 'lead' }, `A preview with ${doc[main].length} of the ${full[main]?.length ?? 0} sample ${label}. Nothing here is saved.`),
    h('section', { class: 'explain-preview', 'aria-label': 'Preview with sample data', tabindex: 0 },
      h('div', { inert: true }, preview(ctx, path, params, doc))),
    h('div', { class: 'row explain-actions' }, actions),
  ];
}

export const explainRoute = { path: 'explain', label: 'Explanation', render: explainScreen };
