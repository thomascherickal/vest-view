import { describe, it, expect, vi } from 'vitest';
import { choose } from '../../src/ui/dialog.js';
import { autosaver } from '../../src/ui/autosave.js';
import { emptyState, loadSample } from '../../src/ui/empty.js';
import { toy, tick } from './toy.js';

const button = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent === text);

describe('dialog', () => {
  it('closes on a choice, Cancel or Escape', () => {
    choose('t', document.createElement('p'), (close) => [Object.assign(document.createElement('button'), { textContent: 'Yes', onclick: close })]);
    button('Yes').click();
    expect(document.querySelector('dialog')).toBeNull();
    const dialog = choose('t', document.createElement('p'), () => []);
    expect(dialog.hasAttribute('open')).toBe(true);
    dialog.dispatchEvent(new Event('cancel'));
    expect(dialog.isConnected).toBe(false);
  });
  it('uses the native modal where there is one', () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    choose('t', document.createElement('p'), () => []);
    button('Cancel').click();
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
    delete HTMLDialogElement.prototype.showModal;
    delete HTMLDialogElement.prototype.close;
  });
});

describe('autosave', () => {
  it('saves after typing stops, at once on leaving, and only when something changed', () => {
    vi.useFakeTimers();
    const save = vi.fn();
    let leave;
    const win = Object.assign(new EventTarget(), { document: new EventTarget() });
    const auto = autosaver({ win, onLeave: (fn) => { leave = fn; } }, save);
    auto.flush();
    auto.touch();
    auto.touch();
    vi.advanceTimersByTime(400);
    expect(save).toHaveBeenCalledTimes(1);
    auto.touch();
    win.dispatchEvent(new Event('pagehide'));
    expect(save).toHaveBeenCalledTimes(2);
    auto.touch();
    leave();
    expect(save).toHaveBeenCalledTimes(3);
    auto.touch();
    win.document.dispatchEvent(new Event('visibilitychange'));
    expect(save).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });
});

describe('empty state', () => {
  it('offers the main action and the sample data', async () => {
    const data = { things: [] };
    const ctx = { app: toy, now: () => 0, rerender: vi.fn(), store: { update: async (fn) => fn(data) } };
    const act = vi.fn();
    document.body.append(emptyState(ctx, 'Empty', 'Nothing yet', 'Add one', act));
    button('Add one').click();
    button('Try sample data').click();
    await tick();
    expect(act).toHaveBeenCalled();
    expect(data.things).toHaveLength(1);
    await loadSample({ ...ctx, app: { ...toy, repair: (d) => { d.repaired = true; } } });
    expect(data.repaired).toBe(true);
  });
});
