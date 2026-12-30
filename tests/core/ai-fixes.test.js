import { describe, it, expect, vi, beforeEach } from 'vitest';
import { recordError, clearError } from '../../src/ai/errors.js';
import { runFix } from '../../src/ai/fixes.js';
import { tick } from './toy.js';
import { $, byText, click, answer, reply, startAi, typeIn } from './ai-helpers.js';

const panel = () => $('#ai-panel').textContent;
const withModel = async (says) => {
  const chat = vi.fn(async () => (typeof says === 'number' ? reply(says, {}) : answer(says)));
  const s = await startAi({ '/chat/completions': chat });
  s.ctx.ai.setKey('sk-or-v1-abcdefghijklmnop');
  $('.ai-toggle').click();
  return { ...s, chat };
};

beforeEach(clearError);

describe('the safe fixes', () => {
  it('can send the last question again, open the key, and repair the data', async () => {
    const { ctx, chat } = await withModel('Answer');
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const note = vi.fn();
    const ui = { note, hide: vi.fn(), send: vi.fn(), last: '' };
    runFix(ctx, 'retry', ui);
    expect(note).toHaveBeenCalledWith('There is no question to send again yet.');
    typeIn($('#ai-question'), 'First?');
    click('Send');
    await vi.advanceTimersByTimeAsync(20);
    recordError('ai', 'x', 0);
    click('Fix the error');
    await vi.advanceTimersByTimeAsync(20);
    click('Send your last question again');
    await vi.advanceTimersByTimeAsync(20);
    expect(chat.mock.calls.length).toBeGreaterThanOrEqual(3);
    runFix(ctx, 'open_settings', ui);
    expect(ctx.win.location.hash).toBe('#/ai-settings');
    ctx.rerender();
    await vi.advanceTimersByTimeAsync(60);
    expect(document.activeElement.id).toBe('ai-key');
    await runFix(ctx, 'repair_data', ui);
    expect(note).toHaveBeenLastCalledWith('Your data was checked and repaired.');
    ctx.app = { ...ctx.app, repair: vi.fn() };
    await runFix(ctx, 'repair_data', ui);
    expect(ctx.app.repair).toHaveBeenCalled();
    expect(runFix(ctx, 'constructor', ui)).toBeUndefined();
    vi.useRealTimers();
  });
});
