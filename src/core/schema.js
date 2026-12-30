/** The shape of the saved document: {schemaVersion, settings, meta, <collection>: [records]}. */
export const SCHEMA_VERSION = 1;

export const freshDoc = (app) => ({
  schemaVersion: SCHEMA_VERSION,
  settings: structuredClone(app.defaults),
  meta: {},
  ...Object.fromEntries(Object.keys(app.collections).map((name) => [name, []])),
});

/** Step n upgrades version n to n + 1. Version 0 is a document saved before versions existed. */
const upgradeFromZero = (doc, app) => {
  const base = freshDoc(app);
  return { ...base, ...doc, settings: { ...base.settings, ...doc.settings } };
};

export function migrate(doc, app, steps = [upgradeFromZero, ...(app.migrations ?? [])]) {
  if (!doc) return freshDoc(app);
  let out = doc;
  for (let v = doc.schemaVersion ?? 0; v < steps.length; v += 1) {
    out = { ...steps[v](out, app), schemaVersion: v + 1 };
  }
  // New settings and collections get defaults without a version bump.
  const base = freshDoc(app);
  return { ...base, ...out, settings: { ...base.settings, ...out.settings } };
}
