import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, $$, click, labelled, settle, type } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('regressions', () => {
  it('keeps answers typed just before opening the editor', async () => {
    const ctx = await start('years/sample-a', { sample: true });
    type(labelled('How and when can I sell?'), 'At IPO');
    go(ctx, 'edit/sample-a');
    await settle();
    type(labelled('Offer name'), 'Renamed');
    await settle();
    expect(ctx.store.data.offers[0]).toMatchObject({ name: 'Renamed', answers: { sell: 'At IPO' } });
  });
  it('restores a removed grant even after leaving the editor', async () => {
    const ctx = await start('edit/sample-a', { sample: true });
    click('Remove grant 1');
    await settle();
    go(ctx, 'years/sample-a');
    expect($('.leave')).toBeNull();
    click('Undo');
    await settle();
    expect(ctx.store.data.offers[0].grants).toHaveLength(1);
    expect($$('.leave')).toHaveLength(1);
  });
  it('does nothing when the offer is gone by the time of Undo', async () => {
    const ctx = await start('edit/sample-a', { sample: true });
    click('Remove grant 1');
    await settle();
    go(ctx, '');
    await ctx.store.update((d) => d.offers.splice(0, 1));
    click('Undo');
    await settle();
    expect(ctx.store.data.offers.map((o) => o.id)).toEqual(ctx.app.sample(0).offers.slice(1).map((o) => o.id));
  });
});
