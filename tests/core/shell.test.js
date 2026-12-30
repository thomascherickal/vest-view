import { describe, it, expect, vi } from 'vitest';
import { boot, parseHash } from '../../src/boot.js';
import { toy, tick } from './toy.js';

const fakeWin = (extra = {}) => Object.assign(new EventTarget(), {
  location: { hash: '', reload: vi.fn() }, navigator: { userAgent: 'x' }, localStorage, document, print: vi.fn(), history, ...extra,
});
const $ = (s) => document.querySelector(s);
const click = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent === text).click();

describe('boot', () => {
  it('parses the address', () => {
    expect(parseHash('#/a/b%20c')).toEqual({ path: 'a', params: ['b c'] });
    expect(parseHash('')).toEqual({ path: '', params: [] });
  });
  it('draws the header, links, footer and the routed screen', async () => {
    const win = fakeWin();
    const ctx = await boot(toy, { win });
    expect($('main').textContent).toBe('empty');
    expect($('.foot').textContent).toContain('A free companion to RECRUITED');
    expect([...document.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(expect.arrayContaining([
      'https://thomascherickal.com/recruited', 'https://thomascherickal.github.io/PWA-App-Store/', 'https://thedigitalfuturist.com/',
    ]));
    ctx.go('hidden/1');
    expect(win.location.hash).toBe('#/hidden/1');
    const left = vi.fn();
    ctx.onLeave(left);
    win.dispatchEvent(new Event('hashchange'));
    expect($('main').textContent).toBe('hidden 1');
    ctx.go('hidden/1');
    expect(left).toHaveBeenCalledTimes(1);
    win.location.hash = '#/nothing';
    ctx.rerender();
    expect($('.tabs [aria-current]').textContent).toBe('Home');
    $('.skip').click();
    $('#theme').value = 'light';
    $('#theme').dispatchEvent(new Event('change'));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('offers installing when the browser does', async () => {
    const win = fakeWin();
    await boot(toy, { win });
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn() });
    win.dispatchEvent(event);
    expect($('.install').hidden).toBe(false);
    $('.install').click();
    expect(event.prompt).toHaveBeenCalled();
    expect($('.install').hidden).toBe(true);
  });
  it('shows export, sample, iOS, storage and update notes', async () => {
    let now = 0;
    const waiting = { postMessage: vi.fn() };
    const sw = Object.assign(new EventTarget(), { controller: {}, register: async () => Object.assign(new EventTarget(), { waiting }) });
    const win = fakeWin({ navigator: { userAgent: 'iPhone', serviceWorker: sw, storage: { persist: async () => true } } });
    const ctx = await boot(toy, { win, now: () => now });
    await tick();
    expect($('[data-id="ios"]').textContent).toContain('install first');
    click('Got it');
    expect($('[data-id="ios"]')).toBeNull();
    click('Reload');
    sw.dispatchEvent(new Event('controllerchange'));
    expect(win.location.reload).toHaveBeenCalled();
    await ctx.store.update((d) => d.things.push({ id: 's', text: 'sample', updatedAt: 1, sample: true }, { id: 'r', text: 'real', updatedAt: 1 }));
    expect($('[data-id="export"]')).toBeNull();
    now = 8 * 86400000;
    click('Remove sample data');
    await tick();
    expect(ctx.store.data.things.map((t) => t.text)).toEqual(['real']);
    expect($('[data-id="sample"]').textContent).toContain('Sample data removed.');
    expect($('[data-id="export"]')).not.toBeNull();
  });
});
