import { describe, it, expect, vi } from 'vitest';
import { boot, parseHash } from '../../src/boot.js';
import { toy, tick } from './toy.js';

const fakeWin = (extra = {}) => Object.assign(new EventTarget(), {
  location: { hash: '', reload: vi.fn() }, navigator: { userAgent: 'x' }, localStorage, document, print: vi.fn(), history, ...extra,
});
const $ = (s) => document.querySelector(s);
const click = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent === text).click();

describe('boot, notes and tabs', () => {
  it('shows the iOS note once, not when installed, and survives a private window', async () => {
    const ios = { userAgent: 'iPad' };
    localStorage.setItem('toy-app:ios-note', 'seen');
    await boot(toy, { win: fakeWin({ navigator: ios }) });
    expect($('[data-id="ios"]')).toBeNull();
    await boot(toy, { win: fakeWin({ navigator: { ...ios, standalone: true } }) });
    expect($('[data-id="ios"]')).toBeNull();
    await boot(toy, { win: fakeWin({ navigator: ios, localStorage: { getItem: () => { throw new Error(); } } }) });
    expect($('[data-id="ios"]')).not.toBeNull();
  });
  it('says when storage is blocked, and redraws after another tab saves', async () => {
    const blocked = await boot(toy, { win: fakeWin(), idb: { open: () => { throw new Error(); } } });
    expect($('[data-id="storage"]').textContent).toContain('private window');
    expect(blocked.store.blocked).toBe(true);
    class Channel extends EventTarget { postMessage() {} }
    let channel;
    const ctx = await boot(toy, { win: fakeWin({ BroadcastChannel: class extends Channel { constructor() { super(); channel = this; } } }) });
    const refresh = vi.spyOn(ctx.store, 'refresh').mockResolvedValue();
    channel.dispatchEvent(new Event('message'));
    expect(refresh).toHaveBeenCalledTimes(1);
    const input = document.body.appendChild(document.createElement('input'));
    input.focus();
    channel.dispatchEvent(new Event('message'));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('boot, when saving fails', () => {
  it('shows why and keeps going', async () => {
    const ctx = await boot(toy, { win: fakeWin() });
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); });
    await ctx.store.update((d) => d.things.push({ id: 'a', text: 'a', updatedAt: 1 }));
    expect($('[data-id="storage"]').textContent).toContain('Storage is full');
  });
});
