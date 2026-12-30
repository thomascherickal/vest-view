import { vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { app } from '../../src/app/app.js';

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
export const byText = (text, tag = 'button') => $$(tag).find((b) => b.textContent === text);
export const click = (text) => byText(text).click();
export const labelled = (text) => {
  const label = $$('label').find((l) => l.textContent.startsWith(text));
  return document.getElementById(label.getAttribute('for')) ?? label.querySelector('input,select,textarea');
};
export const type = (el, value, event = 'input') => {
  el.value = value;
  el.dispatchEvent(new Event(event, { bubbles: true }));
};
// The database runs on real setImmediate, so it is left unfaked and drained here.
export const drain = async () => {
  for (let i = 0; i < 25; i += 1) await new Promise(setImmediate);
};
export const settle = async () => {
  await drain();
  await vi.advanceTimersByTimeAsync(600);
  await drain();
};
export const TIMERS = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'];

export async function start(hash = '', { sample = false, win: extra = {} } = {}) {
  vi.useFakeTimers({ now: new Date(2027, 0, 15, 10), toFake: TIMERS });
  document.body.innerHTML = '<div id="app"></div>';
  const location = { hash: `#/${hash}`, reload: vi.fn() };
  const win = Object.assign(new EventTarget(), { location, navigator: { userAgent: '' }, localStorage, document, print: vi.fn(), history: { replaceState: vi.fn() } }, extra);
  const ctx = await boot(app, { win });
  if (sample) {
    await ctx.store.update((d) => Object.assign(d, app.sample(Date.now())));
    ctx.rerender();
  }
  return ctx;
}
export const go = (ctx, to) => {
  ctx.win.location.hash = `#/${to}`;
  ctx.win.dispatchEvent(new Event('hashchange'));
};
