import { describe, it, expect, vi, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { build } from '../../scripts/precache.mjs';

const slug = JSON.parse(readFileSync('package.json', 'utf8')).name;
const base = `https://example.test/${slug}/`;
const listeners = {};
const stores = new Map();
const cache = (name) => {
  if (!stores.has(name)) stores.set(name, new Map());
  const map = stores.get(name);
  return {
    addAll: async (requests) => requests.forEach((r) => map.set(r.url, `cached ${r.url} ${r.cache}`)),
    match: async (key) => map.get(String(key.url ?? key).split('?')[0]),
  };
};
let source;

beforeAll(async () => {
  source = readFileSync('sw.js', 'utf8');
  globalThis.caches = { open: async (n) => cache(n), keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) };
  vi.stubGlobal('self', {
    location: new URL(`${base}sw.js`),
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
  });
  vi.stubGlobal('fetch', vi.fn(async () => 'network'));
  // Node's Request has no base URL problem here; keep just what the worker reads.
  vi.stubGlobal('Request', class { constructor(url, options) { this.url = String(url); this.cache = options.cache; } });
  await import('../../sw.js');
});

const run = async (type, event = {}) => {
  let done;
  listeners[type]({ ...event, waitUntil: (p) => { done = p; }, respondWith: (p) => { done = p; } });
  return done;
};
const get = (url, extra = {}) => run('fetch', { request: { method: 'GET', url, mode: 'cors', ...extra } });

describe('service worker', () => {
  it('lists every shipped file and a version matching their content', async () => {
    expect(source, 'run: npm run precache').toBe(await build());
    expect(source).toContain(`const PREFIX = '${slug}-';`);
  });
  it('precaches everything, bypassing the HTTP cache', async () => {
    await run('install');
    const [map] = stores.values();
    expect(map.get(`${base}index.html`)).toContain('reload');
  });
  it('deletes only its own old caches, never another app’s', async () => {
    stores.set(`${slug}-old`, new Map());
    stores.set('other-app-v1', new Map());
    await run('activate');
    expect([...stores.keys()]).toContain('other-app-v1');
    expect([...stores.keys()]).not.toContain(`${slug}-old`);
    expect(stores.size).toBe(2);
  });
  it('serves from the cache, then the network', async () => {
    expect(await get(`${base}index.html?x=1`)).toContain('cached');
    expect(await get(`${base}unknown`)).toBe('network');
    expect(await get(`${base}unknown`, { mode: 'navigate' })).toContain('index.html');
    for (const map of stores.values()) map.clear();
    expect(await get(`${base}unknown`, { mode: 'navigate' })).toBe('network');
  });
  it('leaves other requests alone', async () => {
    expect(await get('https://example.test/other-app/x.js')).toBeUndefined();
    expect(await get('https://openrouter.ai/api/v1/models')).toBeUndefined();
    expect(await get(`${base}a`, { method: 'POST' })).toBeUndefined();
  });
  it('skips waiting only when asked', () => {
    listeners.message({ data: 'hello' });
    expect(self.skipWaiting).not.toHaveBeenCalled();
    listeners.message({ data: 'skipWaiting' });
    expect(self.skipWaiting).toHaveBeenCalled();
  });
});
