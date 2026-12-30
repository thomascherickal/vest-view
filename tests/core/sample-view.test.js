import { describe, it, expect, vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { sampleGroups, withLinks } from '../../src/ui/sample-screen.js';
import { sampleState, setSampleState } from '../../src/ui/sample-data.js';
import { toyExplain, toySample, tick } from './toy.js';

const fakeWin = (hash) => Object.assign(new EventTarget(), {
  location: { hash, reload: vi.fn() }, navigator: { userAgent: 'x' }, localStorage, document, history: { replaceState: vi.fn() },
});
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const texts = (s) => $$(s).map((el) => el.textContent);
const button = (text) => $$('button').find((b) => b.textContent === text);
const toast = () => $('.toasts').textContent;
const start = (app = toySample) => boot(app, { win: fakeWin('#/sample-data') });

describe('the sample groups', () => {
  it('group each section by name, sorted, keeping the sample order inside a group', () => {
    const [things, notes] = sampleGroups(toySample, toySample.sample());
    expect(things.total).toBe(11);
    expect(things.groups.map(([name, rs]) => [name, rs.map((r) => r.id).join()])).toEqual([['Even', 's0,s2,s4,s6,s8,s10'], ['Odd', 's1,s3,s5,s7,s9']]);
    expect(notes.groups.map(([name]) => name)).toEqual(['sample 0', 'sample 1', 'sample 2', 'sample 5', 'sample 9']);
  });
  it('follow ...Id links one step', () => expect([...withLinks([{ id: 'n1', thingId: 's5' }])]).toEqual(['n1', 's5']));
});

describe('the Sample Data tab', () => {
  it('sits just before Your data, and only when the app has a sampleView', async () => {
    await start();
    expect(texts('.tabs a')).toEqual(['Explanation', 'Home', 'Sample Data', 'Your data']);
    expect($('.tabs [aria-current]').textContent).toBe('Sample Data');
    await start(toyExplain);
    expect(texts('.tabs a')).not.toContain('Sample Data');
    expect($('main').textContent).toBe('empty');
  });
  it('shows every record, expanded and grouped, with counts and a jump list', async () => {
    await start();
    expect($('main h1').textContent).toBe('Sample data');
    expect(texts('main h2')).toEqual(['Things (11)', 'Notes (6)']);
    expect(texts('main h3')).toEqual(['Even (6)', 'Odd (5)', 'sample 0 (2)', 'sample 1 (1)', 'sample 2 (1)', 'sample 5 (1)', 'sample 9 (1)']);
    expect($$('.sample-card')).toHaveLength(17);
    const first = $('.sample-card');
    expect(first.querySelector('h4').textContent).toBe('sample 0');
    expect([...first.querySelectorAll('p:not(.sample-tags)')].map((p) => p.textContent)).toEqual(['id s0']);
    expect([...first.querySelectorAll('.chip')].map((c) => c.textContent)).toEqual(['first', 'zero']);
    expect($$('.sample-tags')).toHaveLength(1);
    expect(button('Remove sample data')).toBeUndefined();
    const link = $$('.sample-jump a')[1];
    expect(link.textContent).toBe('Odd (5)');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe($('#sample-0-1'));
    $('main h1').click(); // not a link: nothing happens
    expect(document.activeElement).toBe($('#sample-0-1'));
  });
  it('adds all sample data to your own, skipping ids you already have, and removes it again', async () => {
    const ctx = await start();
    setSampleState('toy-app', 'removed');
    await ctx.store.update((d) => d.things.push({ id: 'mine', text: 'mine', updatedAt: 1 }, { id: 's3', text: 'my s3', updatedAt: 1 }));
    button('Add all sample data').click();
    await tick();
    expect(toast()).toBe('Added 16 sample records to your data.');
    expect(sampleState('toy-app')).toBeNull();
    expect(ctx.store.data.things).toHaveLength(12);
    expect(ctx.store.data.things[1].text).toBe('MY S3'); // repaired, and still theirs
    expect(document.activeElement).toBe($('#sample-add-all'));
    expect($('[data-id="sample"]').textContent).toContain('Sample data.');
    button('Add all sample data').click();
    await tick();
    expect(toast()).toBe('All of it is already in your data.');
    $('main .btn.danger').click(); // the banner has one too
    await tick();
    expect(toast()).toBe('Sample data removed.');
    expect(ctx.store.data.things.map((t) => t.id)).toEqual(['mine', 's3']);
    expect(button('Remove sample data')).toBeUndefined();
    expect(document.activeElement).toBe($('#sample-add-all'));
  });
  it('adds one group, with the records it links to', async () => {
    const ctx = await start();
    $('[aria-label="Add this group: Odd"]').click();
    await tick();
    expect(toast()).toBe('Added 5 sample records to your data.');
    expect(document.activeElement).toBe($('#sample-0-1-add'));
    $('[aria-label="Add this group: sample 5"]').click();
    await tick();
    expect(toast()).toBe('Added 1 sample record to your data.');
    $('[aria-label="Add this group: sample 0"]').click();
    await tick();
    expect(ctx.store.data.notes.map((n) => n.id)).toEqual(['n1', 'n0', 'n5']);
    expect(ctx.store.data.things.map((t) => t.id)).toContain('s0');
  });
});
