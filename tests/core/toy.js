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
export const tick = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
