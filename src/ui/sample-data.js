/**
 * Sample data, shared by the empty state, the banner and Your data. Whether the person removed or dismissed it is
 * kept in localStorage `<slug>:sample-state` (settings are per-app and exported, so they are the wrong place).
 */
const key = (slug) => `${slug}:sample-state`;

export function sampleState(slug, storage = globalThis.localStorage) {
  try {
    return storage.getItem(key(slug));
  } catch {
    return null;
  }
}

export function setSampleState(slug, value, storage = globalThis.localStorage) {
  try {
    if (value) storage.setItem(key(slug), value);
    else storage.removeItem(key(slug));
  } catch {
    /* private window: the banner just forgets */
  }
}

export const hasSample = (app, data) => Object.keys(app.collections).some((name) => data[name].some((r) => r.sample));

const total = (app, doc) => Object.keys(app.collections).reduce((n, name) => n + doc[name].length, 0);

/** Adds the sample rows (all, or the ones `keep` says yes to), skipping any id already there, then repairs. Returns how many were added. */
export function addSample(app, doc, now, keep = () => true) {
  const before = total(app, doc);
  for (const [name, records] of Object.entries(app.sample(now))) {
    const ids = new Set(doc[name].map((r) => r.id));
    doc[name].push(...records.filter((r) => !ids.has(r.id) && keep(r)));
  }
  app.repair?.(doc);
  return total(app, doc) - before; // counted after repair, which may drop rows
}

export function removeSample(app, doc) {
  for (const name of Object.keys(app.collections)) doc[name] = doc[name].filter((r) => !r.sample);
  app.repair?.(doc);
}

/** Load, Remove or Restore: the state is set before saving, because saving redraws the banner. */
export function toggleSample({ app, store, now }, action) {
  setSampleState(app.slug, action === 'remove' ? 'removed' : null);
  return store.update((d) => (action === 'remove' ? removeSample(app, d) : addSample(app, d, now())));
}

/** The label of the one button that toggles: Load, Remove or Restore sample data. */
export function sampleAction(app, data) {
  if (hasSample(app, data)) return ['remove', 'Remove sample data'];
  return sampleState(app.slug) ? ['add', 'Restore sample data'] : ['add', 'Load sample data'];
}
