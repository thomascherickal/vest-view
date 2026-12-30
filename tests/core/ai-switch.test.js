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

describe('the assistant sidebar when models fail', () => {
  it('shows each model switch, and failures, and keeps the failure for Explain', async () => {
    const chat = vi.fn(async (o) => (JSON.parse(o.body).model === 'openrouter/free' ? reply(429, {}) : answer('From big')));
    const { ctx } = await startAi({ '/chat/completions': chat, '/models': reply(200, { data: MODELS }) });
    ctx.ai.setKey('sk-or-v1-abcdefghijklmnop');
    $('.ai-toggle').click();
    await ask('Hi');
    expect($('#ai-panel').textContent).toContain('openrouter/free is rate limited (busy)');
    expect($('#ai-panel').textContent).toContain('Trying the next free model that is not rate limited: Big 70B (1 of 2).');
    expect($('#ai-panel').textContent).toContain('big/model-70b:free answered.');
    chat.mockImplementation(async () => reply(401, { error: { message: 'Bad key sk-or-v1-abcdefghijklmnop' } }));
    ctx.ai.save({ model: 'dear/paid' });
    await ask('Hi');
    expect($('.ai-note.bad').textContent).toBe('OpenRouter said (HTTP 401): Bad key [hidden]');
    expect(lastError()).toMatchObject({ kind: 'ai', detail: '401' });
    expect(byText('Copy').textContent).toBe('Copy');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    byText('Copy').click();
    await tick();
    expect($('.ai-msg.assistant button').textContent).toBe('Could not copy');
  });
});
