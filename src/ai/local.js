/** Assistant data kept in this browser only, under `<slug>:ai-<name>`. Never part of a backup. */
export function local(slug, storage = globalThis.localStorage) {
  const key = (name) => `${slug}:ai-${name}`;
  return {
    get(name, fallback) {
      try {
        return JSON.parse(storage.getItem(key(name))) ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(name, value) {
      try {
        if (value === undefined) storage.removeItem(key(name));
        else storage.setItem(key(name), JSON.stringify(value));
      } catch {
        /* private window or full storage: it lasts for this visit only */
      }
    },
  };
}

/** What "Delete all my data" also clears. The model list and rate limits are not personal. */
export const FORGET = ['key', 'history', 'queries', 'settings'];

const SECRET = /sk-[\w-]{10,}|AIza[\w-]{20,}|(?<=Bearer )\S+/g;
/** Hides the key, and anything that looks like one, before text is shown or sent to a model. */
export function redact(text, key = '') {
  const out = key.length >= 8 ? String(text).split(key).join('[hidden]') : String(text);
  return out.replace(SECRET, '[hidden]');
}
