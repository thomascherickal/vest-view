import { vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { toyAi, tick } from './toy.js';

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
export const byText = (text) => $$('button').find((b) => b.textContent === text);
export const click = (text) => byText(text).click();

/** A fetch reply. */
export const reply = (status, body, headers = {}) => ({
  ok: status >= 200 && status < 300, status, statusText: status === 500 ? 'Server error' : '', headers: new Headers(headers), json: async () => body,
});
export const answer = (text) => reply(200, { choices: [{ message: { content: text } }] });

/** A tiny /models list: two free models, the router and two paid ones. */
export const MODELS = [
  { id: 'openrouter/free', name: 'Free Models Router', pricing: { prompt: '0', completion: '0' } },
  { id: 'big/model-70b:free', name: 'Big 70B (free)', pricing: { prompt: '0', completion: '0' }, context_length: 8000 },
  { id: 'small/model-8b:free', name: 'Small 8B (free)', pricing: { prompt: '0', completion: '0' } },
  { id: 'cheap/paid', name: 'Cheap', pricing: { prompt: '0.000001', completion: '0.000002' } },
  { id: 'dear/paid', name: 'Dear', pricing: { prompt: '0.00001', completion: '0.00002' } },
];

export const fakeWin = (fetch, extra = {}) => Object.assign(new EventTarget(), {
  location: { hash: '', reload: vi.fn(), assign: vi.fn(), origin: 'https://example.test', pathname: '/toy/', search: '' },
  navigator: { userAgent: 'x', onLine: true },
  localStorage, sessionStorage, document, history: { replaceState: vi.fn() }, fetch,
}, extra);

/** Boots the toy app with the assistant; `routes` answers by URL: {'/models': reply, '/chat/completions': fn}. */
export async function startAi(routes = {}, extra = {}) {
  const fetch = vi.fn(async (url, options) => {
    const path = url.replace('https://openrouter.ai/api/v1', '');
    const found = routes[path] ?? reply(404, {});
    return typeof found === 'function' ? found(options) : found;
  });
  const win = fakeWin(fetch, extra);
  const ctx = await boot(toyAi, { win });
  await tick();
  return { ctx, win, fetch };
}

export const go = (ctx, to) => {
  ctx.win.location.hash = `#/${to}`;
  ctx.win.dispatchEvent(new Event('hashchange'));
};
export const typeIn = (el, value, event = 'input') => {
  el.value = value;
  el.dispatchEvent(new Event(event, { bubbles: true }));
};
export const key = (el, k, extra = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...extra }));
