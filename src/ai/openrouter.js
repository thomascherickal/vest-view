/**
 * Every request the app makes outside its own files, all to openrouter.ai. `fetch` is passed in, so tests never
 * touch the network. Errors carry .status (0 when nothing came back) and, for 429, .reset in ms since 1970.
 */
import { ranked } from './rank.js';
import { aiError, looksFree } from './fallback.js';

export const API = 'https://openrouter.ai/api/v1';
export const MAX_TOKENS = 16000; // the longest reply a paid model may write, so one answer can never run up a bill
const FRESH = 6 * 3600000; // a saved model list stays fresh for six hours

async function request(fetch, path, options = {}) {
  let response;
  try {
    response = await fetch(`${API}${path}`, options);
  } catch {
    throw aiError(0, 'No connection to OpenRouter. Check that you are online.');
  }
  const body = await response.json().catch(() => ({}));
  const code = response.ok ? Number(body?.error?.code) || 0 : response.status;
  if (!code) return body;
  const headers = body?.error?.metadata?.headers ?? {};
  const error = aiError(code, `OpenRouter said (HTTP ${code}): ${body?.error?.message ?? (response.statusText || 'no reason given')}`);
  error.reset = response.headers?.get?.('x-ratelimit-reset') ?? headers['X-RateLimit-Reset'];
  throw error;
}

const json = (key, body, extra = {}) => ({
  method: 'POST',
  headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json', ...extra },
  body: JSON.stringify(body),
});

/** One reply from one model. Paid models get max_tokens; free ones none. */
export async function chat({ fetch, key, model, messages, referer, title }) {
  const body = { model, messages, ...(looksFree(model) ? {} : { max_tokens: MAX_TOKENS }) };
  const reply = await request(fetch, '/chat/completions', json(key, body, { 'HTTP-Referer': referer, 'X-Title': title }));
  const text = reply?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw aiError(502, 'OpenRouter sent an empty reply. Try again.');
  return text.trim();
}

/** What OpenRouter knows about this key: its label, limit and usage. */
export async function checkKey(fetch, key) {
  const { data = {} } = await request(fetch, '/key', { headers: { Authorization: `Bearer ${key}` } });
  const limit = data.limit == null ? 'no limit' : `$${Number(data.limit).toFixed(2)} limit`;
  return `Key works: ${data.label || 'unnamed key'}, ${limit}, $${Number(data.usage || 0).toFixed(2)} used${data.is_free_tier ? ', free tier' : ''}.`;
}

/** Swaps the one-time code from OpenRouter's sign-in page, and our own secret, for a key. */
export async function exchangeCode(fetch, code, verifier) {
  const reply = await request(fetch, '/auth/keys', json('', { code, code_verifier: verifier, code_challenge_method: 'S256' }));
  if (typeof reply?.key !== 'string' || !reply.key) throw aiError(502, 'OpenRouter did not hand over a key. Press Connect to try again.');
  return reply.key;
}

/** {free, paid}: the saved list while fresh, else a new download (saved), else the saved one however old. */
export async function catalog(store, fetch, now, force = false) {
  const saved = store.get('models', null);
  if (saved && !force && now - saved.saved < FRESH) return saved.list;
  try {
    const reply = await request(fetch, '/models');
    if (!Array.isArray(reply?.data)) throw aiError(502, 'no list');
    const list = ranked(reply.data);
    store.set('models', { saved: now, list });
    return list;
  } catch (error) {
    if (saved) return saved.list;
    throw aiError(error.status, `OpenRouter's list of models did not load (HTTP ${error.status}). Press Refresh to try again.`);
  }
}
