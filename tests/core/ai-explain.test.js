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

describe('Explain the error and Fix the error', () => {
  it('say there is nothing to do when nothing went wrong', async () => {
    await withModel('x');
    click('Explain the error');
    await tick();
    expect(panel()).toContain('There is no error to explain.');
    click('Fix the error');
    await tick();
    expect(panel()).toContain('There is no error to fix.');
  });
  it('use the built-in rules offline or without a key', async () => {
    const { ctx, chat } = await withModel('x');
    recordError('storage', 'Storage is full', 'full');
    ctx.win.navigator.onLine = false;
    click('Explain the error');
    await tick();
    expect(panel()).toContain('Storage is full');
    expect(panel()).toContain('Built-in help (no internet connection or no key');
    ctx.win.navigator.onLine = true;
    ctx.ai.setKey('');
    click('Fix the error');
    await tick();
    expect(chat).not.toHaveBeenCalled();
    click('Open Your data to export a backup');
    expect(ctx.win.location.hash).toBe('#/data');
    expect($('#ai-panel').hidden).toBe(false);
  });
  it('ask the model in plain words, with the key hidden, and keep the error it explains', async () => {
    const { chat } = await withModel('Your key was wrong. Paste it again.');
    recordError('ai', 'Bad key sk-or-v1-abcdefghijklmnop', 401);
    click('Explain the error');
    await tick();
    const sent = JSON.parse(chat.mock.calls[0][0].body).messages;
    expect(sent[0].content).toContain('at most 120 words');
    expect(sent[1].content).toBe('Kind: ai\nCode: 401\nMessage: Bad key [hidden]');
    expect(panel()).toContain('Your key was wrong. Paste it again.Explained by AI');
  });
  it('run a fix the model picks only from the list, and only when pressed', async () => {
    const { ctx, chat } = await withModel('Reload.');
    recordError('script', 'boom');
    click('Fix the error');
    await tick();
    expect(JSON.parse(chat.mock.calls[0][0].body).messages[0].content).toContain('retry, free_model, open_settings, reload, repair_data, export_data');
    expect(ctx.win.location.reload).not.toHaveBeenCalled();
    expect(panel()).toContain('Fix chosen by AI');
    click('Reload the page');
    expect(ctx.win.location.reload).toHaveBeenCalled();
    chat.mockResolvedValue(answer('delete_everything'));
    recordError('storage', 'x', 'blocked');
    click('Fix the error');
    await tick();
    expect(byText('Open Your data to export a backup')).toBeTruthy();
    expect(panel()).toContain('Built-in fix (the AI did not name a safe one)');
  });
  it('fall back to the built-in help when the model fails, without losing the error', async () => {
    await withModel(429);
    recordError('ai', 'x', 429);
    click('Fix the error');
    await tick();
    expect(panel()).toContain('Built-in help (the AI could not answer)');
    expect(panel()).toContain('openrouter/free is rate limited (busy)');
    click('Switch to the free model router (openrouter/free)');
    expect(panel()).toContain('Switched to the free model router.');
  });
});
