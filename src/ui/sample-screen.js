/**
 * The Sample Data tab, shared by every app with a `sampleView` field in src/app/app.js:
 *   sampleView: { sections: [{ collection: 'stories', title: 'Stories',
 *     groupBy: (record, all) => 'Group name', item: (record, all) => ({ title, lines: ['plain text'], tags: [] }) }] }
 * `all` is the whole sample (app.sample(now)). Every record is shown, expanded and grouped, with Add all sample
 * data, Remove sample data, and Add this group for each group.
 */
import { h, button } from '../core/dom.js';
import { addSample, hasSample, setSampleState, toggleSample } from './sample-data.js';

/** Each section's groups, sorted by name; records keep their sample order. */
export function sampleGroups(app, all) {
  return app.sampleView.sections.map((section) => {
    const groups = new Map();
    for (const record of all[section.collection]) {
      const name = section.groupBy(record, all);
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(record);
    }
    return { ...section, total: all[section.collection].length, groups: [...groups].sort(([a], [b]) => a.localeCompare(b)) };
  });
}

/** The ids of these records and of the records their `...Id` fields point at, so a run never lands without its story. */
export function withLinks(records) {
  const ids = new Set(records.map((r) => r.id));
  for (const r of records) for (const [key, value] of Object.entries(r)) if (key.endsWith('Id')) ids.add(value);
  return ids; // ponytail: one level of links, and ids are assumed unique across collections (sample ids are prefixed)
}

const plural = (n) => `${n} sample ${n === 1 ? 'record' : 'records'}`;

async function add(ctx, ids, focus) {
  let added = 0;
  setSampleState(ctx.app.slug, null); // before saving, which redraws the banner
  await ctx.store.update((d) => { added = addSample(ctx.app, d, ctx.now(), ids ? (r) => ids.has(r.id) : undefined); });
  ctx.toast(added ? `Added ${plural(added)} to your data.` : 'All of it is already in your data.');
  ctx.rerender();
  document.getElementById(focus)?.focus(); // the pressed button was redrawn
}

async function remove(ctx) {
  await toggleSample(ctx, 'remove');
  ctx.toast('Sample data removed.');
  ctx.rerender();
  document.getElementById('sample-add-all').focus();
}

/** One listener for every jump link: focus the group heading, which scrolls to it, without touching the address. */
function jump(event) {
  const link = event.target.closest('a[data-jump]');
  if (!link) return;
  event.preventDefault();
  document.getElementById(link.dataset.jump).focus();
}

const card = ({ title, lines = [], tags = [] }) => h('li', { class: 'card sample-card' },
  h('h4', null, title),
  lines.filter(Boolean).map((line) => h('p', null, line)),
  tags.length > 0 && h('p', { class: 'sample-tags' }, tags.map((t) => h('span', { class: 'chip' }, t))));

function group(ctx, section, all, [name, records], id) {
  return h('section', { class: 'sample-group', 'aria-labelledby': id },
    h('div', { class: 'row spread' },
      h('h3', { id, tabindex: '-1' }, `${name} (${records.length})`),
      button('Add this group', () => add(ctx, withLinks(records), `${id}-add`), '', { id: `${id}-add`, 'aria-label': `Add this group: ${name}` })),
    h('ul', { class: 'sample-cards' }, records.map((r) => card(section.item(r, all)))));
}

export function sampleScreen(ctx) {
  const { app, store } = ctx;
  const all = app.sample(ctx.now());
  return h('div', { class: 'sample-view', onclick: jump },
    h('h1', null, 'Sample data'),
    h('p', { class: 'lead' }, 'Every made-up entry that comes with the app, grouped. Add them to what you have to try the app out. They are marked, and you can remove them at any time.'),
    h('div', { class: 'row' },
      button('Add all sample data', () => add(ctx, null, 'sample-add-all'), 'primary', { id: 'sample-add-all' }),
      hasSample(app, store.data) && button('Remove sample data', () => remove(ctx), 'danger')),
    sampleGroups(app, all).map((section, s) => h('section', { class: 'sample-section', 'aria-labelledby': `sample-${s}` },
      h('h2', { id: `sample-${s}` }, `${section.title} (${section.total})`),
      h('nav', { 'aria-label': `Groups of ${section.title}` }, h('ul', { class: 'sample-jump' },
        section.groups.map(([name, records], g) => h('li', null, h('a', { href: '#/sample-data', 'data-jump': `sample-${s}-${g}` }, `${name} (${records.length})`))))),
      section.groups.map((entry, g) => group(ctx, section, all, entry, `sample-${s}-${g}`)))));
}

export const sampleRoute = { path: 'sample-data', label: 'Sample Data', render: sampleScreen };
