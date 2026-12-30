import { h } from '../../src/core/dom.js';
/** A tiny app used to test the shared shell without any app-specific rules. */
export const toy = {
  slug: 'toy-app',
  name: 'Toy App',
  about: 'A toy.',
  defaults: { size: 1 },
  settingsSpec: { size: 'num' },
  collections: { things: { id: 'str', text: 'str', updatedAt: 'num', sample: { opt: 'bool' } } },
  sample: () => ({ things: [{ id: 's', text: 'sample', updatedAt: 1, sample: true }] }),
  routes: [
    { path: '', label: 'Home', render: (ctx) => ctx.store.data.things.map((t) => t.text).join(',') || 'empty' },
    { path: 'hidden', render: (ctx, params) => `hidden ${params.join('+')}` },
  ],
};
/** The same toy with the AI assistant switched on. */
export const toyAi = {
  ...toy,
  ai: { queries: Array.from({ length: 10 }, (_, i) => `Question ${i + 1}?`), context: (d) => `${d.things.length} things` },
};
export const tick = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
/** The same toy with an Explanation pane; `notes` point at `things`, to test the sample preview's links. */
const thing = (i) => ({ id: `s${i}`, text: `sample ${i}`, updatedAt: 1, sample: true });
const note = (i, to) => ({ id: `n${i}`, thingId: `s${to}`, updatedAt: 1, sample: true });
export const toyExplain = {
  ...toy,
  labels: { things: 'toy things' },
  collections: { ...toy.collections, notes: { id: 'str', thingId: 'str', updatedAt: 'num', sample: { opt: 'bool' } } },
  sample: () => ({ things: Array.from({ length: 11 }, (_, i) => thing(i)), notes: [note(0, 0), note(1, 5), note(2, 1), note(3, 2), note(4, 9), note(5, 0)] }),
  repair: (doc) => doc.things.forEach((t) => { t.text = t.text.toUpperCase(); }),
  explain: { what: 'It keeps things.', steps: ['Add a thing.', 'Look at it.'], preview: 'peek/x' },
  routes: [
    ...toy.routes,
    { path: 'peek', render: (ctx, params) => [
      `peek ${params[0]}: ${ctx.store.data.things.map((t) => t.text).join(',')} / ${ctx.store.data.notes.length} notes`,
      h('button', { type: 'button', onclick: () => { ctx.store.update((d) => d.things.push(thing(99))); ctx.go('hidden'); ctx.toast('saved'); ctx.shell.banner('x', 'hello'); ctx.store.subscribe(() => {})(); } }, 'Change it'),
    ] },
    { path: 'broken', render: () => { throw new Error('nope'); } },
  ],
};
/** The Explanation toy with a Sample Data tab: things grouped odd or even, notes by the thing they belong to. */
export const toySample = {
  ...toyExplain,
  sampleView: { sections: [
    { collection: 'things', title: 'Things', groupBy: (r) => (Number(r.id.slice(1)) % 2 ? 'Odd' : 'Even'), item: (r) => ({ title: r.text, lines: [`id ${r.id}`, ''], tags: r.id === 's0' ? ['first', 'zero'] : undefined }) },
    { collection: 'notes', title: 'Notes', groupBy: (r, all) => all.things.find((t) => t.id === r.thingId).text, item: (r) => ({ title: r.id }) },
  ] },
};
