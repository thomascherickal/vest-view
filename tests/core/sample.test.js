import { describe, it, expect, vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { addSample, sampleState, setSampleState } from '../../src/ui/sample-data.js';
import { loadSample } from '../../src/ui/empty.js';
import { toy, tick } from './toy.js';

const $ = (s) => document.querySelector(s);
const byText = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent === text);
const start = (hash = '') => boot(toy, { win: Object.assign(new EventTarget(), { location: { hash }, navigator: { userAgent: '' }, localStorage, document }) });
const banner = () => $('[data-id="sample"]');
const settle = async () => { for (let i = 0; i < 5; i += 1) await tick(); }; // a busy machine needs more than one turn

describe('the sample data button', () => {
  it('never shows for someone who never loaded sample data', async () => {
    await start();
    expect(banner()).toBeNull();
  });
  it('removes, restores, and can be closed for good', async () => {
    const ctx = await start();
    await loadSample(ctx);
    expect(ctx.store.data.things).toHaveLength(1);
    byText('Remove sample data').click();
    await settle();
    expect(ctx.store.data.things).toEqual([]);
    expect(banner().textContent).toContain('Sample data removed.');
    expect(sampleState('toy-app')).toBe('removed');
    byText('Restore sample data').click();
    await settle();
    expect(ctx.store.data.things.map((t) => t.id)).toEqual(['s']);
    expect(banner().textContent).toContain('These entries are made up.');
    byText('Remove sample data').click();
    await settle();
    $('[aria-label="Close"]').click();
    expect(banner()).toBeNull();
    expect(sampleState('toy-app')).toBe('dismissed');
    ctx.rerender();
    expect(banner()).toBeNull();
  });
  it('restores without doubling rows that are still there, and repairs', () => {
    const repair = vi.fn();
    const doc = { things: [{ id: 's', text: 'kept' }] };
    addSample({ ...toy, repair }, doc, 0);
    expect(doc.things).toEqual([{ id: 's', text: 'kept' }]);
    expect(repair).toHaveBeenCalledWith(doc);
  });
  it('has the same toggle on Your data, and Delete everything forgets it', async () => {
    const ctx = await start('#/data');
    byText('Load sample data').click();
    await settle();
    expect(ctx.store.data.things).toHaveLength(1);
    // Two buttons now: the banner's and the screen's.
    [...document.querySelectorAll('main button')].find((b) => b.textContent === 'Remove sample data').click();
    await settle();
    expect([...document.querySelectorAll('main button')].some((b) => b.textContent === 'Restore sample data')).toBe(true);
    const typed = byText('Delete all my data').parentElement.querySelector('input');
    typed.value = 'DELETE';
    typed.dispatchEvent(new Event('input'));
    byText('Delete all my data').click();
    await settle();
    expect(sampleState('toy-app')).toBeNull();
    expect(banner()).toBeNull();
  });
  it('copes with storage that refuses', () => {
    const broken = { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } };
    expect(sampleState('x', broken)).toBeNull();
    expect(() => setSampleState('x', 'removed', broken)).not.toThrow();
  });
});
