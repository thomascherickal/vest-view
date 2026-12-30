import { describe, it, expect, vi } from 'vitest';
import { chat, checkKey, exchangeCode, catalog, MAX_TOKENS } from '../../src/ai/openrouter.js';
import { challenge, signInAddress, finishSignIn } from '../../src/ai/connect.js';
import { local } from '../../src/ai/local.js';
import { reply, answer, MODELS, fakeWin } from './ai-helpers.js';

const call = (fetch, model = 'openrouter/free') => chat({ fetch, key: 'sk-or-v1-secret', model, messages: [], referer: 'https://example.test', title: 'Toy App' });

describe('OpenRouter requests', () => {
  it('sends the key, the app headers, and max_tokens only for paid models', async () => {
    const fetch = vi.fn(async () => answer('  hello  '));
    expect(await call(fetch)).toBe('hello');
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(options.headers).toMatchObject({ Authorization: 'Bearer sk-or-v1-secret', 'HTTP-Referer': 'https://example.test', 'X-Title': 'Toy App' });
    expect(JSON.parse(options.body)).toEqual({ model: 'openrouter/free', messages: [] });
    await call(fetch, 'cheap/paid');
    expect(JSON.parse(fetch.mock.calls[1][1].body).max_tokens).toBe(MAX_TOKENS);
  });
  it('turns failures into errors with a status, and a 429 into a reset time', async () => {
    await expect(call(async () => { throw new TypeError('Failed to fetch'); })).rejects.toMatchObject({ status: 0 });
    await expect(call(async () => reply(401, { error: { message: 'No auth' } }))).rejects.toThrow('OpenRouter said (HTTP 401): No auth');
    await expect(call(async () => reply(500, 'not json'))).rejects.toThrow('(HTTP 500): Server error');
    await expect(call(async () => reply(503, {}))).rejects.toThrow('no reason given');
    await expect(call(async () => reply(429, {}, { 'X-RateLimit-Reset': '123' }))).rejects.toMatchObject({ status: 429, reset: '123' });
    const inBody = { error: { code: 429, message: 'busy', metadata: { headers: { 'X-RateLimit-Reset': '456' } } } };
    await expect(call(async () => reply(200, inBody))).rejects.toMatchObject({ status: 429, reset: '456' });
    await expect(call(async () => ({ ok: true, json: async () => { throw new Error(); } }))).rejects.toMatchObject({ status: 502 });
    await expect(call(async () => answer('  '))).rejects.toThrow('empty reply');
  });
  it('tests a key and describes its limits', async () => {
    const fetch = vi.fn(async () => reply(200, { data: { label: 'mine', limit: 5, usage: 1.5, is_free_tier: true } }));
    expect(await checkKey(fetch, 'k')).toBe('Key works: mine, $5.00 limit, $1.50 used, free tier.');
    expect(fetch.mock.calls[0]).toEqual(['https://openrouter.ai/api/v1/key', { headers: { Authorization: 'Bearer k' } }]);
    expect(await checkKey(async () => reply(200, { data: { limit: null } }), 'k')).toBe('Key works: unnamed key, no limit, $0.00 used.');
    expect(await checkKey(async () => reply(200, {}), 'k')).toBe('Key works: unnamed key, no limit, $0.00 used.');
  });
  it('keeps the ranked list for six hours, refreshes on request, and falls back to an old one', async () => {
    const store = local('toy');
    const fetch = vi.fn(async () => reply(200, { data: MODELS }));
    expect((await catalog(store, fetch, 0)).free).toHaveLength(3);
    await catalog(store, fetch, 1000);
    expect(fetch).toHaveBeenCalledTimes(1);
    await catalog(store, fetch, 1000, true);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(store.get('models'))).not.toContain('pricing');
    expect((await catalog(store, async () => reply(500, {}), 7 * 3600000)).paid).toHaveLength(2);
    localStorage.clear();
    await expect(catalog(store, async () => reply(200, { data: 'x' }), 0)).rejects.toThrow("OpenRouter's list of models did not load (HTTP 502)");
  });
});

describe('Connect with OpenRouter (PKCE)', () => {
  it('makes the S256 challenge from the secret', async () => {
    // RFC 7636, appendix B.
    expect(await challenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
  it('sends the person to OpenRouter and swaps the code for a key on the way back', async () => {
    const win = fakeWin();
    const address = new URL(await signInAddress(win, 'toy'));
    expect(address.origin + address.pathname).toBe('https://openrouter.ai/auth');
    expect(address.searchParams.get('callback_url')).toBe('https://example.test/toy/');
    expect(address.searchParams.get('code_challenge_method')).toBe('S256');
    const verifier = sessionStorage.getItem('toy:ai-verifier');
    expect(address.searchParams.get('code_challenge')).toBe(await challenge(verifier));

    win.location.search = '?code=abc';
    win.fetch = vi.fn(async () => reply(200, { key: 'sk-or-v1-new' }));
    expect(await finishSignIn(win, 'toy', win.fetch)).toBe('sk-or-v1-new');
    expect(JSON.parse(win.fetch.mock.calls[0][1].body)).toEqual({ code: 'abc', code_verifier: verifier, code_challenge_method: 'S256' });
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/toy/#/ai-settings');
    expect(sessionStorage.getItem('toy:ai-verifier')).toBeNull();
    // A reload with the same code, or a code with no secret, does nothing.
    expect(await finishSignIn(win, 'toy', win.fetch)).toBeNull();
  });
  it('does nothing on an ordinary visit, and says when no key came back', async () => {
    expect(await finishSignIn({ location: {} }, 'toy')).toBeNull();
    sessionStorage.setItem('toy:ai-verifier', 'v');
    const win = { location: { search: '?code=x', pathname: '/', hash: '#/data' }, sessionStorage };
    await expect(exchangeCode(async () => reply(200, {}), 'x', 'v')).rejects.toThrow('did not hand over a key');
    await expect(finishSignIn(win, 'toy', async () => reply(403, {}))).rejects.toMatchObject({ status: 403 });
  });
});
