import { describe, it, expect } from 'vitest';
import { tick } from './toy.js';
import { $, $$, click, reply, MODELS, startAi, go, typeIn } from './ai-helpers.js';

describe('the docked assistant', () => {
  it('tries the model list again on a later visit when the first found no connection', async () => {
    const { win, fetch } = await startAi({ '/models': reply(200, { data: MODELS }) });
    win.navigator.onLine = false;
    $('.ai-toggle').click();
    expect($('#ai-panel').textContent).toContain('The list of models needs an internet connection');
    await tick();
    $('.ai-toggle').focus();
    win.navigator.onLine = true;
    $('.ai-toggle').click();
    $('#ai-model-side').focus(); // still loading: no second request
    await tick();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect($$('#ai-model-side option')).toHaveLength(3);
  });
  it('shows the saved conversation at once, and empties it when the history is cleared', async () => {
    localStorage.setItem('toy-app:ai-history', JSON.stringify([{ role: 'user', content: 'Old question' }, { role: 'assistant', content: 'Old answer' }]));
    const { ctx } = await startAi();
    expect($$('.ai-msg')).toHaveLength(2);
    ctx.ai.save({ share: false }); // other changes leave it alone
    expect($$('.ai-msg')).toHaveLength(2);
    go(ctx, 'ai-settings');
    click('Clear chat history');
    expect($$('.ai-msg')).toHaveLength(0);
  });
  it('forgets the conversation when all data is deleted', async () => {
    localStorage.setItem('toy-app:ai-history', JSON.stringify([{ role: 'user', content: 'Old question' }]));
    const { ctx } = await startAi();
    go(ctx, 'data');
    typeIn($$('main input').at(-1), 'DELETE');
    click('Delete all my data');
    await tick();
    expect($('#ai-panel').textContent).not.toContain('Old question');
  });
  it('drops the old "Show the assistant button" setting', async () => {
    localStorage.setItem('toy-app:ai-settings', JSON.stringify({ button: false, length: 'long' }));
    const { ctx } = await startAi();
    expect(ctx.ai.settings()).not.toHaveProperty('button');
    expect(ctx.ai.settings().length).toBe('long');
    ctx.ai.save({ share: false });
    expect(JSON.parse(localStorage.getItem('toy-app:ai-settings'))).not.toHaveProperty('button');
    expect($('.ai-toggle').hidden).toBe(false);
    go(ctx, 'ai-settings');
    expect($('main').textContent).not.toContain('Show the assistant button');
  });
});
