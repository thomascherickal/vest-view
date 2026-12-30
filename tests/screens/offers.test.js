import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, $$, click, settle, type } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('offers screen', () => {
  it('starts empty, loads sample data and removes it with one click', async () => {
    const ctx = await start();
    expect($('.empty').textContent).toContain('What does your offer really pay?');
    click('Add my offer');
    expect(ctx.win.location.hash).toBe('#/edit/new');
    ctx.win.location.hash = '#/';
    ctx.rerender();
    click('Try sample data');
    await settle();
    expect($$('.offer')).toHaveLength(20);
    expect($('main').textContent).toContain('Year 2 drops 11.8%');
    expect($('main').textContent).toContain('Not financial, tax or legal advice.');
    click('Remove sample data');
    await settle();
    expect(ctx.store.data.offers).toEqual([]);
  });
  it('says what to fix on an incomplete, unnamed offer', async () => {
    const ctx = await start('', { sample: true });
    await ctx.store.update((d) => Object.assign(d.offers[0], { name: '', base: '' }));
    ctx.rerender();
    expect($('.offer').textContent).toContain('Untitled offer');
    expect($('.offer').textContent).toContain('Needs fixing: Enter the base salary.');
  });
});

describe('years screen', () => {
  it('is empty without an offer', async () => {
    const ctx = await start('years');
    click('Add my offer');
    expect(ctx.win.location.hash).toBe('#/edit/new');
  });
  it('shows the table, moves the share price and resets it', async () => {
    const ctx = await start('years/sample-a', { sample: true });
    const face = () => $$('tr.total td').map((c) => c.textContent).slice(0, 5);
    expect(face()[0]).toBe('142,000.00');
    expect($('main').textContent).toContain('not guaranteed');
    type($('.price input'), '200');
    expect(face()[0]).toBe('154,000.00');
    $('.price input').dispatchEvent(new Event('change'));
    expect($('[role="status"]').textContent).toContain('200%');
    click('Reset');
    expect(face()[0]).toBe('142,000.00');
    const about = $('.total .info');
    about.click();
    expect(about.getAttribute('aria-expanded')).toBe('true');
    about.click();
    expect(about.getAttribute('aria-expanded')).toBe('false');
    type($('.no-print select'), 'sample-b', 'change');
    expect(ctx.win.location.hash).toBe('#/years/sample-b');
  });
  it('shows what leaving early costs', async () => {
    await start('years/sample-a', { sample: true });
    const months = $('.leave input[type="number"]');
    const leave = () => $('.leave').textContent;
    expect(leave()).toContain('NOTHING: 0 of 4,800 units');
    expect(leave()).toContain('Stay 1 more month,');
    type(months, '12');
    expect(leave()).not.toContain('NOTHING');
    expect(leave()).toContain('You keep 1,200 units');
    expect(leave()).toContain('Stay 3 more months');
    type($('.leave input[type="range"]'), '48');
    expect(months.value).toBe('48');
    expect(leave()).toContain('Everything in this grant has vested.');
    type(months, '1');
    expect(leave()).toContain('after 1 full month,');
    type(months, '');
    expect(leave()).toContain('after 0 full months');
  });
  it('copes with options, no grants, broken offers and later vesting', async () => {
    const ctx = await start('years/sample-b', { sample: true });
    expect($('.leave').textContent).toContain('Grant 1, options');
    await ctx.store.update((d) => Object.assign(d.offers[1].grants[0], { months: '72' }));
    ctx.rerender();
    expect($('main').textContent).toContain('units vest after year 5');
    await ctx.store.update((d) => Object.assign(d.offers[0], { grants: [], clawback: '', guaranteed: true, name: '' }));
    await ctx.store.update((d) => Object.assign(d.offers[1], { name: '' }));
    go(ctx, 'years/sample-a');
    expect($('.leave')).toBeNull();
    expect($('.price')).toBeNull();
    expect($('h1').textContent).toBe('Untitled offer');
    await ctx.store.update((d) => Object.assign(d.offers[0], { base: '' }));
    ctx.rerender();
    click('Fix this offer');
    expect(ctx.win.location.hash).toBe('#/edit/sample-a');
    await ctx.store.update((d) => d.offers.splice(1));
    go(ctx, 'years');
    expect($('main .no-print select')).toBeNull();
  });
});
