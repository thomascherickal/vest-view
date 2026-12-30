import { describe, it, expect, vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { sampleSlice } from '../../src/ui/explain.js';
import { toy, toyExplain, tick } from './toy.js';

const fakeWin = (hash = '') => {
  const win = Object.assign(new EventTarget(), { location: { hash, reload: vi.fn() }, navigator: { userAgent: 'x' }, localStorage, document, print: vi.fn() });
  win.history = { replaceState: vi.fn((state, title, url) => { win.location.hash = url; }) };
  return win;
};
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const button = (text) => $$('button').find((b) => b.textContent === text);
const tabs = () => $$('.tabs a').map((a) => a.textContent);

describe('the sample slice', () => {
  it('keeps the first fifth, rounded up, drops records linked to a dropped one, then repairs', () => {
    const { doc, full } = sampleSlice(toyExplain, 0);
    expect(full.things).toHaveLength(11);
    expect(doc.things.map((t) => t.id)).toEqual(['s0', 's1', 's2']);
    expect(doc.things[0].text).toBe('SAMPLE 0');
    expect(doc.notes.map((n) => n.id)).toEqual(['n0', 'n2']);
    expect(doc.settings).toEqual({ size: 1 });
  });
  it('works without repair', () => expect(sampleSlice(toy, 0).doc.things.map((t) => t.text)).toEqual(['sample']));
});

describe('the Explanation pane', () => {
  it('opens first on a fresh visit, as the first tab, with the steps and a read-only preview', async () => {
    const win = fakeWin();
    const ctx = await boot(toyExplain, { win, landing: 'explain' });
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '#/explain');
    expect(tabs()).toEqual(['Explanation', 'Home', 'Your data']);
    expect($('.tabs [aria-current]').textContent).toBe('Explanation');
    expect($('main h1').textContent).toBe('What Toy App does');
    expect($('.explain-what').textContent).toBe('It keeps things.');
    expect($$('.explain-steps li').map((li) => li.textContent)).toEqual(['Add a thing.', 'Look at it.']);
    expect($('main .lead').textContent).toBe('A preview with 3 of the 11 sample toy things. Nothing here is saved.');
    const frame = $('.explain-preview');
    expect(frame.getAttribute('aria-label')).toBe('Preview with sample data');
    expect(frame.querySelector('[inert]').textContent).toContain('peek x: SAMPLE 0,SAMPLE 1,SAMPLE 2 / 2 notes');
    const update = vi.spyOn(ctx.store, 'update');
    frame.querySelector('button').click();
    await tick();
    expect(update).not.toHaveBeenCalled();
    expect(ctx.store.data.things).toEqual([]);
    expect(win.location.hash).toBe('#/explain');
    expect($('.toasts').children).toHaveLength(0);
    expect($('[data-id="x"]')).toBeNull();
  });
  it('keeps an explicit #/ and a visit without the option on the main screen', async () => {
    const win = fakeWin('#/');
    await boot(toyExplain, { win, landing: 'explain' });
    expect(win.history.replaceState).not.toHaveBeenCalled();
    expect($('main').textContent).toBe('empty');
    await boot(toyExplain, { win: fakeWin() });
    expect($('main').textContent).toBe('empty');
  });
  it('is not there for an app without an explain field', async () => {
    const win = fakeWin();
    await boot(toy, { win, landing: 'explain' });
    expect(win.history.replaceState).not.toHaveBeenCalled();
    expect(tabs()).not.toContain('Explanation');
    win.location.hash = '#/explain';
    win.dispatchEvent(new Event('hashchange'));
    expect($('main').textContent).toBe('empty');
  });
  it('loads the full sample and opens the previewed screen', async () => {
    const win = fakeWin('#/explain');
    const ctx = await boot(toyExplain, { win });
    button('Try it with sample data').click();
    await tick();
    expect(ctx.store.data.things).toHaveLength(11);
    expect(ctx.store.data.notes).toHaveLength(6);
    expect(win.location.hash).toBe('#/peek/x');
  });
  it('starts with no data', async () => {
    const win = fakeWin('#/explain');
    await boot(toyExplain, { win }).then(() => button('Start with my own data').click());
    expect(win.location.hash).toBe('#/');
  });
  it('offers to open the first tab once there is data', async () => {
    const win = fakeWin('#/explain');
    const ctx = await boot(toyExplain, { win });
    await ctx.store.update((d) => d.things.push({ id: 'r', text: 'real', updatedAt: 1 }));
    ctx.rerender();
    expect(button('Try it with sample data')).toBeUndefined();
    button('Open Home').click();
    expect(win.location.hash).toBe('#/');
  });
  it('shows the main screen for an unknown preview path, and a note when drawing fails', async () => {
    const plain = { ...toyExplain, labels: undefined, explain: { ...toyExplain.explain, preview: 'nowhere' } };
    await boot(plain, { win: fakeWin('#/explain') });
    expect($('main .lead').textContent).toBe('A preview with 3 of the 11 sample things. Nothing here is saved.');
    expect($('.explain-preview [inert]').textContent).toBe('SAMPLE 0,SAMPLE 1,SAMPLE 2');
    await boot({ ...toyExplain, explain: { ...toyExplain.explain, preview: 'broken' } }, { win: fakeWin('#/explain') });
    expect($('.explain-preview').textContent).toContain('The preview could not be drawn here.');
  });
});
