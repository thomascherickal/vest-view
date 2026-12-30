import { describe, it, expect, vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { makeExport } from '../../src/core/backup.js';
import { freshDoc } from '../../src/core/schema.js';
import { toy, tick } from './toy.js';

const $ = (s) => document.querySelector(s);
const click = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent === text).click();
const start = async (hash = '#/data') => {
  const win = Object.assign(new EventTarget(), { location: { hash }, navigator: { userAgent: '' }, localStorage, document });
  return boot(toy, { win });
};
const choose = async (text) => {
  const input = $('input[type="file"]');
  Object.defineProperty(input, 'files', { configurable: true, value: text === null ? [] : [{ text: async () => text }] });
  input.dispatchEvent(new Event('change'));
  await tick();
};
const backup = makeExport(toy, { ...freshDoc(toy), things: [{ id: 'a', text: 'from file', updatedAt: 1 }] }, 0);

describe('your data screen', () => {
  it('exports and remembers that it did', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const ctx = await start();
    await ctx.store.update((d) => d.things.push({ id: 'x', text: 'x', updatedAt: 1 }));
    click('Export my data');
    await tick();
    expect(ctx.store.data.meta.unsavedSince).toBeNull();
    click('Export first');
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
  });
  it('explains a bad file and changes nothing', async () => {
    const ctx = await start();
    await choose(null);
    await choose('rubbish');
    expect($('[role="alert"]').textContent).toContain('not valid JSON');
    expect(ctx.store.data.things).toEqual([]);
  });
  it.each(['Merge', 'Replace'])('shows what it found, then does %s', async (mode) => {
    const ctx = await start();
    await ctx.store.update((d) => d.things.push({ id: 'mine', text: 'mine', updatedAt: 1 }));
    await choose(backup);
    expect($('main').textContent).toContain('Found: 1 things.');
    click(mode);
    await tick();
    expect(ctx.store.data.things.map((t) => t.id)).toEqual(mode === 'Merge' ? ['mine', 'a'] : ['a']);
  });
  it('deletes everything only after typing DELETE', async () => {
    const ctx = await start();
    await ctx.store.update((d) => d.things.push({ id: 'x', text: 'secret', updatedAt: 1 }));
    const go = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Delete all my data');
    const typed = go.parentElement.querySelector('input');
    typed.value = 'delete';
    typed.dispatchEvent(new Event('input'));
    expect(go.disabled).toBe(true);
    typed.value = 'DELETE';
    typed.dispatchEvent(new Event('input'));
    go.click();
    await tick();
    expect(ctx.store.data).toMatchObject({ things: [], meta: {} });
  });
  it('has an About screen with the three sites', async () => {
    await start('#/about');
    expect($('main h1').textContent).toBe('About Toy App');
    expect($('main').innerHTML).toContain('https://thomascherickal.github.io');
  });
});
