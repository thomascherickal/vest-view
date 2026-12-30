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

describe('AI settings, the model list and connecting', () => {
  it('says why the list did not load, and does not try offline', async () => {
    const { win } = await settings({ '/models': reply(500, {}) });
    expect($('main').textContent).toContain("OpenRouter's list of models did not load (HTTP 500)");
    win.navigator.onLine = false;
    click('Refresh');
    expect($('main').textContent).toContain('The list of models needs an internet connection');
  });
  it('saves the key that comes back from OpenRouter, or says why not', async () => {
    sessionStorage.setItem('toy-app:ai-verifier', 'v');
    const { ctx } = await startAi({ '/auth/keys': reply(200, { key: 'sk-or-v1-fromoauth' }) }, { location: { hash: '', search: '?code=c', pathname: '/toy/' } });
    await ctx.assistant.done;
    expect(ctx.ai.key()).toBe('sk-or-v1-fromoauth');
    expect($('.toasts').textContent).toContain('Connected to OpenRouter');
    sessionStorage.setItem('toy-app:ai-verifier', 'v');
    const bad = await startAi({ '/auth/keys': reply(400, {}) }, { location: { hash: '', search: '?code=c', pathname: '/toy/' } });
    await bad.ctx.assistant.done;
    expect($('.toasts').textContent).toContain('Could not connect to OpenRouter');
  });
});
