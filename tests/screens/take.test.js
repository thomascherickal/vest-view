import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, $$, click, labelled, settle, type } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('take it with you', () => {
  it('prints, exports CSV and saves answers', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const saved = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const ctx = await start('years/sample-a', { sample: true });
    click('Print or save as PDF');
    expect(ctx.win.print).toHaveBeenCalled();
    click('Export CSV');
    expect(saved).toHaveBeenCalled();
    expect(await URL.createObjectURL.mock.calls[0][0].text()).toContain('Face total');
    expect($('main').textContent).toContain('5 still to ask');
    for (const input of $$('.answers input')) type(input, 'yes');
    expect($('main').textContent).toContain('You have an answer to every question.');
    await settle();
    expect(ctx.store.data.offers[0].answers.sell).toBe('yes');
    type(labelled('How and when can I sell?'), 'at IPO');
    await ctx.store.update((d) => d.offers.splice(0, 1));
    go(ctx, '');
    await settle();
    expect(ctx.store.data.offers).toHaveLength(19);
  });
});

describe('compare screen', () => {
  it('asks for two offers', async () => {
    const ctx = await start('compare');
    click('Add my offer');
    expect(ctx.win.location.hash).toBe('#/edit/new');
    await ctx.store.update((d) => d.offers.push(ctx.app.sample(Date.now()).offers[0]));
    go(ctx, 'compare');
    expect($('.empty').textContent).toContain('two complete offers');
  });
  it('gives the verdict, follows the share price and respects the choice', async () => {
    const ctx = await start('compare', { sample: true });
    const verdict = () => $('.verdict').textContent;
    expect(verdict()).toBe('Ridgeline Systems, Staff Engineer pays more in year 1 and over four years.');
    const boxes = $$('input[type="checkbox"]');
    boxes[2].click();
    boxes[3].click();
    expect(verdict()).toBe('Offer A pays more in year 1. Offer B pays more over four years.');
    type($('.price input'), '0');
    expect(verdict()).toContain('Offer B pays more over four years.');
    const [a] = boxes;
    a.click();
    expect($('main').textContent).toContain('Choose at least two offers.');
    a.click();
    expect(verdict()).toBeTruthy();
    expect(ctx.store.data.rates).toEqual([]);
  });
  it('takes no more than four', async () => {
    const ctx = await start('', { sample: true });
    const [first] = ctx.store.data.offers;
    await ctx.store.update((d) => ['c', 'd', 'e'].forEach((id) => d.offers.push({ ...first, id, name: '' })));
    go(ctx, 'compare');
    const boxes = $$('input[type="checkbox"]');
    boxes.at(-1).click();
    expect(boxes.at(-1).checked).toBe(false);
    expect($('.toast').textContent).toContain('Up to four');
    boxes[0].click();
    boxes.at(-1).click();
    expect(boxes.at(-1).checked).toBe(true);
    expect($('table').textContent).toContain('Untitled offer');
  });
  it('needs a typed, dated rate for another currency', async () => {
    const ctx = await start('', { sample: true });
    await ctx.store.update((d) => Object.assign(d.offers[1], { currency: 'EUR' }));
    go(ctx, 'compare');
    expect($('main').textContent).toContain('Type a rate for EUR');
    expect($('.verdict')).toBeNull();
    const rate = labelled('1 EUR in USD');
    type(rate, 'abc');
    await settle();
    expect($('main').textContent).toContain('Type a number above zero');
    type(rate, '1.10');
    await settle();
    expect($('main').textContent).toContain('1 EUR = 1.10 USD, entered 15 Jan 2027.');
    expect($('.verdict').textContent).toBeTruthy();
    type(rate, '1.20');
    await settle();
    expect(ctx.store.data.rates).toHaveLength(1);
    ctx.rerender();
    expect(labelled('1 EUR in USD').value).toBe('1.20');
    click('Reset');
  });
});
