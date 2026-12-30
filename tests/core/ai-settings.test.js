import { describe, it, expect, vi } from 'vitest';
import { lastError } from '../../src/ai/errors.js';
import { PAID_WARNING } from '../../src/ai/picker.js';
import { tick } from './toy.js';
import { $, $$, byText, click, reply, MODELS, startAi, go, typeIn } from './ai-helpers.js';

const status = () => $('main [role="status"]').textContent;
const label = (text) => $$('label').find((l) => l.textContent.includes(text));
const toggleBox = (text) => {
  const box = label(text).querySelector('input');
  box.checked = !box.checked;
  box.dispatchEvent(new Event('change'));
};
const settings = async (routes = {}) => {
  const s = await startAi({ '/models': reply(200, { data: MODELS }), ...routes });
  go(s.ctx, 'ai-settings');
  await tick();
  return s;
};

describe('AI settings', () => {
  it('shows the cost warning, the model picker and the switches', async () => {
    await settings();
    expect($('main h1').textContent).toBe('AI settings');
    expect($('.ai-warning').textContent).toContain('about 20 requests a minute and 50 a day');
    expect($$('#ai-model option').map((o) => o.value)).toEqual(['openrouter/free', 'big/model-70b:free', 'small/model-8b:free']);
    expect($('main').textContent).toContain('3 free and 2 paid models');
    expect(label('Only show free models').querySelector('input').checked).toBe(true);
    expect(label('Share the current screen').querySelector('input').checked).toBe(true);
    expect(byText('Refresh')).toBeTruthy();
  });
  it('shows paid models when asked, and warns while one is chosen, in both pickers', async () => {
    const { ctx } = await settings();
    toggleBox('Only show free models');
    expect($$('#ai-model optgroup')[1].label).toBe('Paid models, cheapest first');
    $('.ai-toggle').click();
    typeIn($('#ai-model'), 'cheap/paid', 'change');
    expect(ctx.ai.settings().model).toBe('cheap/paid');
    expect($('#ai-model-side').value).toBe('cheap/paid');
    expect($$('main .note.warn').some((n) => !n.hidden && n.textContent === PAID_WARNING)).toBe(true);
    toggleBox('Only show free models');
    expect($('#ai-model').value).toBe('cheap/paid');
    expect($$('#ai-model option').at(-1).textContent).toBe('cheap/paid');
  });
  it('saves, shows, tests and removes the key', async () => {
    const check = vi.fn(async () => reply(200, { data: { label: 'mine', usage: 0 } }));
    const { ctx, win } = await settings({ '/key': check });
    const input = $('#ai-key');
    expect(input.type).toBe('password');
    click('Show');
    expect(input.type).toBe('text');
    click('Hide');
    expect(input.type).toBe('password');
    click('Save key');
    expect(status()).toBe('There is no key to save.');
    typeIn(input, ' sk-or-v1-abcdefghijklmnop ');
    click('Save key');
    expect(localStorage.getItem('toy-app:ai-key')).toBe('"sk-or-v1-abcdefghijklmnop"');
    click('Test key');
    await tick();
    expect(status()).toBe('Key works: mine, no limit, $0.00 used.');
    check.mockResolvedValueOnce(reply(401, { error: { message: 'bad sk-or-v1-abcdefghijklmnop' } }));
    click('Test key');
    await tick();
    expect(status()).toBe('OpenRouter said (HTTP 401): bad [hidden]');
    expect(lastError().detail).toBe('401');
    win.navigator.onLine = false;
    click('Test key');
    expect(status()).toContain('needs an internet connection');
    click('Remove key');
    expect(ctx.ai.key()).toBe('');
    expect(input.value).toBe('');
  });
  it('connects with OpenRouter in one click', async () => {
    const { win } = await settings();
    click('Connect with OpenRouter');
    await tick();
    expect(win.location.assign.mock.calls[0][0]).toMatch(/^https:\/\/openrouter\.ai\/auth\?callback_url=/);
    win.navigator.onLine = false;
    click('Connect with OpenRouter');
    await tick();
    expect(win.location.assign).toHaveBeenCalledTimes(1);
  });
  it('changes what is shared, the reply length, the button, and clears the chat', async () => {
    const { ctx } = await settings();
    toggleBox('Share the current screen');
    typeIn($$('main select').at(-1), 'long', 'change');
    toggleBox('Show the assistant button');
    expect(ctx.ai.settings()).toMatchObject({ share: false, length: 'long', button: false });
    expect($('.ai-toggle').hidden).toBe(true);
    ctx.ai.saved.set('history', [{ role: 'user', content: 'x' }]);
    click('Clear chat history');
    expect(ctx.ai.history()).toEqual([]);
    expect($('main').textContent).toContain('Chat history cleared.');
  });
});
