import { SCHEMA_VERSION, freshDoc, migrate } from './schema.js';
import { clean } from './validate.js';

export function makeExport(app, doc, now) {
  const data = { settings: doc.settings };
  for (const name of Object.keys(app.collections)) data[name] = doc[name];
  return JSON.stringify({ app: app.slug, schemaVersion: SCHEMA_VERSION, exportedAt: new Date(now).toISOString(), data }, null, 2);
}

/** Returns {data, counts} or {error}. Never changes anything. */
export function readImport(app, text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    return { error: 'This file is not valid JSON, so nothing was changed.' };
  }
  if (file?.app !== app.slug) return { error: `This file is not a ${app.name} backup, so nothing was changed.` };
  if (!Number.isInteger(file.schemaVersion) || file.schemaVersion < 1 || file.schemaVersion > SCHEMA_VERSION) {
    return { error: 'This backup comes from a different version of the app, so nothing was changed.' };
  }
  try {
    const raw = file.data ?? {};
    const data = { settings: clean({ ...freshDoc(app).settings, ...raw.settings }, app.settingsSpec, 'settings') };
    for (const [name, spec] of Object.entries(app.collections)) {
      data[name] = clean(raw[name], { list: spec }, name);
    }
    const counts = Object.keys(app.collections).map((name) => [app.labels?.[name] ?? name, data[name].length]);
    return { data: migrate({ ...data, schemaVersion: file.schemaVersion, meta: {} }, app), counts };
  } catch (error) {
    return { error: `This backup is damaged: ${error.message}. Nothing was changed.` };
  }
}

/** Merge keeps the newer copy of each record. Replace takes the file as it is. */
export function applyImport(app, doc, incoming, mode) {
  if (mode === 'replace') doc.settings = structuredClone(incoming.settings);
  for (const name of Object.keys(app.collections)) {
    const byId = new Map(mode === 'replace' ? [] : doc[name].map((record) => [record.id, record]));
    for (const record of incoming[name]) {
      const old = byId.get(record.id);
      if (!old || (record.updatedAt ?? 0) >= (old.updatedAt ?? 0)) byId.set(record.id, record);
    }
    doc[name] = [...byId.values()];
  }
  return app.repair?.(doc) ?? doc;
}

export const needsExport = (meta, now) => meta.unsavedSince != null && now - meta.unsavedSince >= 7 * 86400000;
