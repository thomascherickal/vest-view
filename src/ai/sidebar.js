/**
 * The assistant, always open: a column on the right on wide screens, a panel after the page on narrow ones (ai.css).
 * Top to bottom: the title, the model picker, the messages, "Explain the error" and "Fix the error", the typing box.
 * The "AI" button in the header moves focus to the typing box. Text is only ever text nodes, never markup.
 */
import { h, fill, button } from '../core/dom.js';
import { copyText } from '../core/files.js';
import { modelPicker } from './picker.js';
import { askBox } from './queries.js';
import { describe } from './fallback.js';
import { FIXES, recordError } from './errors.js';
import { runFix } from './fixes.js';

export const OFFLINE = 'The AI assistant needs an internet connection. Everything else in the app works offline.';

export function mountSidebar(ctx) {
  const { ai, shell } = ctx;
  const panel = h('aside', { id: 'ai-panel', class: 'ai-panel no-print', 'aria-label': 'AI assistant' });
  const log = h('div', { class: 'ai-log', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversation' });
  const fixArea = h('div', { class: 'ai-fix' });
  let last = '';

  const note = (text, kind = '') => log.appendChild(h('p', { class: `ai-note ${kind}`.trim() }, text));
  const bubble = (role, text) => {
    const copy = role === 'assistant' && button('Copy', async (e) => {
      e.target.textContent = (await copyText(text)) ? 'Copied' : 'Could not copy';
    });
    log.append(h('div', { class: `ai-msg ${role}` }, h('p', { class: 'ai-who' }, role === 'user' ? 'You' : 'Assistant'), h('p', { class: 'pre' }, text), copy));
    log.scrollTop = log.scrollHeight;
  };

  async function send(question) {
    last = question;
    bubble('user', question);
    if (!ai.online()) return note(recordError('ai', OFFLINE, 0).message, 'warn');
    if (!ai.key()) {
      recordError('ai', 'There is no OpenRouter key yet.', 'nokey');
      return log.appendChild(h('p', { class: 'ai-note warn' }, 'Add your OpenRouter key first, in ', h('a', { href: '#/ai-settings' }, 'AI settings'), '.'));
    }
    const wait = note('Thinking...');
    try {
      bubble('assistant', await ai.send(question, (event) => note(describe(event))));
    } catch (error) {
      note(error.message, 'bad');
    } finally {
      wait.remove();
    }
    return undefined;
  }

  async function diagnose(wantFix) {
    fill(fixArea);
    const wait = note('Looking at the last error...');
    const found = await ai.diagnose(wantFix, (event) => note(describe(event)));
    wait.remove();
    if (!found) return note(`There is no error to ${wantFix ? 'fix' : 'explain'}. Nothing has gone wrong so far.`);
    log.append(h('div', { class: 'ai-msg assistant' }, h('p', { class: 'ai-who' }, found.title), h('p', { class: 'pre' }, found.text), h('p', { class: 'hint' }, found.source)));
    // found.fix is always one of FIXES: the rules choose from it, and a model's answer is checked against it.
    if (wantFix) {
      fill(fixArea, h('p', null, 'Suggested fix. It runs only when you press it:'),
        button(FIXES.get(found.fix), () => { ask.box.focus(); fill(fixArea); runFix(ctx, found.fix, { send: () => send(last), last, note }); }, 'primary'));
    }
    return undefined;
  }

  const picker = modelPicker(ctx, 'ai-model-side', { lazy: true });
  const ask = askBox(ctx, send);
  const toggle = button('AI', () => ask.box.focus(), 'ai-toggle', { 'aria-label': 'AI assistant', 'aria-controls': 'ai-panel' });
  const redraw = () => {
    fill(log);
    ai.history().forEach((m) => bubble(m.role, m.content));
  };
  fill(panel, h('h2', null, 'AI assistant'), picker.el, log,
    h('div', { class: 'row ai-actions' }, button('Explain the error', () => diagnose(false)), button('Fix the error', () => diagnose(true))),
    fixArea, ask.el);
  redraw();
  ai.subscribe((what) => what === 'history' && redraw());
  // The model list loads when the person first comes to the panel, never with the page (and so never while offline).
  panel.addEventListener('focusin', picker.ensure);
  shell.tools.prepend(toggle);
  shell.main.after(panel);
  return { send, panel, toggle };
}
