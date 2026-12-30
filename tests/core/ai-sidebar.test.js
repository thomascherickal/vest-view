import { describe, it, expect, vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { lastError } from '../../src/ai/errors.js';
import { toy, tick } from './toy.js';
import { $, $$, byText, click, reply, answer, MODELS, startAi, fakeWin, key, typeIn } from './ai-helpers.js';

const ask = async (text) => {
  typeIn($('#ai-question'), text);
  click('Send');
  await tick();
};
const chatBodies = (fetch) => fetch.mock.calls.filter(([url]) => url.endsWith('/chat/completions')).map(([, o]) => JSON.parse(o.body));

describe('the assistant sidebar', () => {
  it('is only there when the app has an ai field', async () => {
    await boot(toy, { win: fakeWin() });
    expect($('.ai-toggle')).toBeNull();
    expect($$('.tabs a').map((a) => a.textContent)).not.toContain('AI settings');
  });
  it('opens from the header, takes focus, and closes with Escape or Close', async () => {
    const { fetch } = await startAi({ '/models': reply(200, { data: MODELS }) });
    const toggle = $('.ai-toggle');
    expect(toggle.getAttribute('aria-controls')).toBe('ai-panel');
    expect($$('.tabs a').map((a) => a.textContent)).toContain('AI settings');
    expect($('#ai-panel').hidden).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe($('#ai-question'));
    expect($('#ai-panel [role="log"]').getAttribute('aria-live')).toBe('polite');
    await tick();
    expect(fetch.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/models');
    expect($$('#ai-model-side option')).toHaveLength(3);
    key($('#ai-question'), 'a');
    key($('#ai-question'), 'Escape');
    expect($('#ai-panel').hidden).toBe(true);
    expect($('#ai-panel').children).toHaveLength(0);
    expect(document.activeElement).toBe(toggle);
    toggle.click();
    $('#ai-panel [aria-label="Close"]').click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    toggle.click();
    expect($('#ai-panel').hidden).toBe(true);
  });
  it('says what is missing when offline or without a key', async () => {
    const { ctx } = await startAi();
    $('.ai-toggle').click();
    await ask('Hello?');
    expect($('#ai-panel').textContent).toContain('Add your OpenRouter key first');
    $('#ai-panel a[href="#/ai-settings"]').click();
    expect($('#ai-panel').hidden).toBe(true);
    ctx.win.navigator.onLine = false;
    $('.ai-toggle').click();
    await ask('Hello?');
    expect($('#ai-panel').textContent).toContain('needs an internet connection');
  });
  it('sends the question with the screen and a summary, and keeps the conversation', async () => {
    const chat = vi.fn(async () => answer('Hi there'));
    const { ctx, fetch } = await startAi({ '/chat/completions': chat, '/models': reply(200, { data: MODELS }) });
    ctx.ai.setKey('sk-or-v1-abcdefghijklmnop');
    Object.defineProperty(ctx.shell.main, 'innerText', { configurable: true, value: '  On screen: empty  ' });
    $('.ai-toggle').click();
    await ask('What is sk-or-v1-abcdefghijklmnop for?');
    const [body] = chatBodies(fetch);
    expect(body.messages[0].content).toMatch(/^You are the assistant inside Toy App, a free offline app that goes with the book RECRUITED\. A toy\./);
    expect(body.messages[0].content).toContain('What the person sees on screen now:\nOn screen: empty');
    expect(body.messages[0].content).toContain('A summary of their data: 0 things');
    expect(body.messages[1]).toEqual({ role: 'user', content: 'What is [hidden] for?' });
    expect(chat.mock.calls[0][0].headers['X-Title']).toBe('Toy App');
    expect($$('.ai-msg.assistant')[0].textContent).toContain('Hi there');
    // Replies are text, never markup.
    chat.mockResolvedValueOnce(answer('<img src=x onerror=alert(1)>'));
    await ask('Again');
    expect($('#ai-panel img')).toBeNull();
    expect(chatBodies(fetch)[1].messages).toHaveLength(4);
    // Copy, then reopen: the conversation is still there.
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async () => {}) } });
    $('.ai-msg.assistant button').click();
    await tick();
    expect($('.ai-msg.assistant button').textContent).toBe('Copied');
    $('.ai-toggle').click();
    $('.ai-toggle').click();
    expect($$('.ai-msg')).toHaveLength(4);
    // Sharing off: only the question; ten turns at most.
    ctx.ai.save({ share: false, length: 'short' });
    for (let i = 0; i < 10; i += 1) await ask(`Q${i}`);
    const last = chatBodies(fetch).at(-1).messages;
    expect(last[0].content).not.toContain('sees on screen');
    expect(last[0].content).toContain('at most 80 words');
    expect(last).toHaveLength(1 + 20 + 1);
    expect(ctx.ai.history()).toHaveLength(20);
  });
});
