import { describe, it, expect } from 'vitest';
import { createAi, systemPrompt } from '../../src/ai/state.js';
import { toyAi } from './toy.js';
import { $, startAi, go, fakeWin } from './ai-helpers.js';

describe('the shared screens with the assistant on', () => {
  it('tell the truth about what leaves the device', async () => {
    const { ctx } = await startAi();
    go(ctx, 'about');
    expect($('main').textContent).toContain('The AI assistant is optional');
    go(ctx, 'data');
    expect($('main .lead').textContent).toContain('except the questions you send to the AI assistant');
  });
  it('docks the assistant after the page content, before the footer', async () => {
    const { ctx } = await startAi();
    expect(ctx.assistant.sidebar.panel.previousElementSibling).toBe($('main'));
    expect(ctx.assistant.sidebar.panel.nextElementSibling).toBe($('.foot'));
  });
  it('sends no summary when the app gives none, and adds the reply length', () => {
    const app = { ...toyAi, ai: { queries: [] } };
    const ai = createAi({ app, win: fakeWin(), shell: { main: { textContent: ' screen ' } }, store: { data: {} } });
    const [system] = ai.messages('q');
    expect(system.content).toContain('sees on screen now:\nscreen');
    expect(system.content).not.toContain('summary');
    expect(systemPrompt(app, 'long')).toMatch(/unless asked\. You may write up to 500 words when it helps\.$/);
    expect(systemPrompt(app)).toMatch(/at most 200 words unless asked\.$/);
  });
});
