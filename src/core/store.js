import { openDb, transact } from './db.js';
import { migrate } from './schema.js';

/**
 * The app's data. `update(fn)` changes a fresh copy and saves it. When storage is blocked or
 * full the change stays in memory, so nothing typed is lost, and `onError` is told.
 */
export async function createStore(app, { idb, now = Date.now, channel, persist, onError = () => {} } = {}) {
  let db = null;
  let saved;
  let persisted = false;
  const listeners = new Set();
  try {
    db = await openDb(app.slug, idb);
    saved = await transact(db);
  } catch {
    db = null;
  }
  let doc = migrate(saved, app);
  const emit = () => listeners.forEach((listener) => listener(doc));

  async function write(change) {
    let next;
    const apply = (current) => {
      next = migrate(structuredClone(current ?? doc), app);
      change(next);
      return next;
    };
    if (!db) {
      doc = apply(doc);
      return onError('blocked');
    }
    try {
      doc = await transact(db, apply);
    } catch (error) {
      if (!next) throw error;
      doc = next;
      return onError(error?.name === 'QuotaExceededError' ? 'full' : 'failed');
    }
    channel?.postMessage('changed');
    return undefined;
  }

  const store = {
    get data() {
      return doc;
    },
    blocked: !db,
    async update(change, { quiet = false } = {}) {
      await write((next) => {
        change(next);
        if (quiet) return;
        next.meta.changedAt = now();
        next.meta.unsavedSince ??= now();
      });
      if (!quiet && db && !persisted) {
        persisted = true;
        await persist?.()?.catch(() => false);
      }
      emit();
    },
    markExported: () => store.update((d) => Object.assign(d.meta, { exportedAt: now(), unsavedSince: null }), { quiet: true }),
    async refresh() {
      if (!db) return;
      doc = migrate(await transact(db), app);
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  if (channel) channel.onmessage = () => store.refresh();
  return store;
}
