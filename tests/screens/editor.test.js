import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, $$, byText, click, labelled, settle, type } from './helpers.js';

afterEach(() => vi.useRealTimers());

const tick = (box) => box.click();

describe('offer editor', () => {
  it('saves a new offer as you type and adds, changes, removes and restores grants', async () => {
    const ctx = await start('edit/new');
    expect($('h1').textContent).toBe('New offer');
    const offer = () => ctx.store.data.offers[0];
    type(labelled('Offer name'), 'Acme');
    type(labelled('Base salary a year'), '100000');
    type(labelled('Currency'), 'EUR', 'change');
    type(labelled('Paid in'), '2', 'change');
    tick($('label.check input'));
    await settle();
    expect(offer()).toMatchObject({ name: 'Acme', base: '100000', currency: 'EUR', signOnYear: 2, guaranteed: true });
    expect(ctx.win.history.replaceState).toHaveBeenCalledWith(null, '', `#/edit/${offer().id}`);
    expect($('main').textContent).toContain('This offer is complete.');
    click('Add RSUs');
    expect($('main').textContent).toContain('Enter the units in grant 1.');
    type(labelled('Units'), '1000');
    type(labelled('Price per unit'), '10');
    type(labelled('Vests'), 'custom', 'change');
    type(labelled('Percent each year'), '25, 25, 25, 24');
    expect($('.problems').textContent).toContain('adds up to 99, not 100');
    type(labelled('Vests'), 'monthly', 'change');
    type(labelled('Type'), 'options', 'change');
    type(labelled('Strike price'), '5');
    click('Add options');
    expect($$('.grant')).toHaveLength(2);
    click('Remove grant 2');
    expect($$('.grant')).toHaveLength(1);
    click('Undo');
    expect($$('.grant')).toHaveLength(2);
    click('Remove grant 2');
    await settle();
    expect(offer().grants).toHaveLength(1);
    click('See the years');
    await settle();
    expect(ctx.win.location.hash).toBe(`#/years/${offer().id}`);
  });
  it('edits, deletes with Undo, and says when an offer is gone', async () => {
    const ctx = await start('edit/sample-a', { sample: true });
    expect($('h1').textContent).toBe('Edit offer');
    $('form').dispatchEvent(new Event('submit', { cancelable: true }));
    type(labelled('Offer name'), 'Renamed');
    await settle();
    expect(ctx.store.data.offers[0].name).toBe('Renamed');
    click('Delete offer');
    await settle();
    expect(ctx.store.data.offers.map((o) => o.id)).toEqual(ctx.app.sample(0).offers.slice(1).map((o) => o.id));
    click('Undo');
    await settle();
    expect(ctx.store.data.offers).toHaveLength(20);
    go(ctx, 'edit/nope');
    expect($('h1').textContent).toBe('That offer is gone');
    expect(byText('See the years')).toBeUndefined();
  });
  it('does nothing when the offer to delete has already gone', async () => {
    const ctx = await start('edit/sample-a', { sample: true });
    await ctx.store.update((d) => d.offers.splice(0, 1));
    click('Delete offer');
    await settle();
    expect($('.toast')).toBeNull();
  });
});
