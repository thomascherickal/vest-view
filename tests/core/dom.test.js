import { describe, it, expect, vi } from 'vitest';
import { h, fill, field, button, select } from '../../src/core/dom.js';
import { createToaster } from '../../src/core/toast.js';
import { download, copyText, newId, dateStamp } from '../../src/core/files.js';

describe('dom', () => {
  it('sets attributes, properties and events, and never parses text as markup', () => {
    const click = vi.fn();
    const el = h('div', { class: 'a', hidden: true, title: 't', 'data-x': 0, nope: null, no: false, gone: undefined, onclick: click }, '<b>x</b>', [null, false, undefined, 0]);
    el.click();
    expect(el.outerHTML).toBe('<div class="a" hidden="" title="t" data-x="0">&lt;b&gt;x&lt;/b&gt;0</div>');
    expect(click).toHaveBeenCalled();
    expect(h('input', { value: 'v', checked: true }).checked).toBe(true);
    expect(fill(el, ['a', null], 'b').textContent).toBe('ab');
  });
  it('labels fields and links their hint', () => {
    const wrap = field('Name', h('input'), 'A hint');
    const input = wrap.querySelector('input');
    expect(wrap.querySelector('label').getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-hint`);
    expect(field('Other', h('input', { id: 'mine' })).querySelector('input').id).toBe('mine');
  });
  it('builds buttons and selects', () => {
    expect(button('Go', () => {}).className).toBe('btn');
    expect(select('b', ['a', ['b', 'Bee']]).value).toBe('b');
    expect(select('a', ['a'], { id: 's' }).id).toBe('s');
  });
});

describe('toast', () => {
  it('offers Undo for ten seconds', () => {
    vi.useFakeTimers();
    const host = h('div');
    const toast = createToaster(host);
    const undo = vi.fn();
    toast('Deleted', undo);
    host.querySelector('button').click();
    expect(undo).toHaveBeenCalled();
    expect(host.textContent).toBe('');
    toast('Deleted', undo);
    vi.advanceTimersByTime(9999);
    expect(host.textContent).toContain('Undo');
    vi.advanceTimersByTime(1);
    expect(host.textContent).toBe('');
    toast('Saved');
    expect(host.querySelector('button')).toBeNull();
    vi.useRealTimers();
  });
});

describe('files', () => {
  it('downloads through a temporary link', () => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    download('a.json', '{}');
    vi.runAllTimers();
    expect(click).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x');
    vi.useRealTimers();
  });
  it('copies, makes ids and date stamps', async () => {
    expect(await copyText('a', { writeText: async () => {} })).toBe(true);
    expect(await copyText('a', { writeText: async () => { throw new Error(); } })).toBe(false);
    expect(await copyText('a')).toBe(false);
    expect(newId()).not.toBe(newId());
    expect(dateStamp(new Date(2027, 0, 5, 12))).toBe('2027-01-05');
  });
});
