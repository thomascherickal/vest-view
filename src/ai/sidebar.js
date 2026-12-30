/**
 * The assistant: an "AI" button in the header opens a panel on the right (a full sheet on phones). Top to bottom:
 * title and Close, the model picker, the messages, "Explain the error" and "Fix the error", the typing box.
 * Its contents exist only while it is open. Text is only ever text nodes, never markup.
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
  const panel = h('aside', { id: 'ai-panel', class: 'ai-panel no-print', 'aria-label': 'AI assistant', hidden: true });
  const toggle = button('AI', () => (panel.hidden ? show() : hide()), 'ai-toggle', { 'aria-expanded': 'false', 'aria-controls': 'ai-panel' });
  const log = h('div', { class: 'ai-log', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversation' });
  const fixArea = h('div', { class: 'ai-fix' });
  let picker;
  let ask;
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
      return log.appendChild(h('p', { class: 'ai-note warn' }, 'Add your OpenRouter key first, in ', h('a', { href: '#/ai-settings', onclick: hide }, 'AI settings'), '.'));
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
        button(FIXES.get(found.fix), () => { ask.box.focus(); fill(fixArea); runFix(ctx, found.fix, { send: () => send(last), last, note, hide }); }, 'primary'));
    }
    return undefined;
  }

  function show() {
    picker = modelPicker(ctx, 'ai-model-side');
    ask = askBox(ctx, send);
    fill(log);
    ai.history().forEach((m) => bubble(m.role, m.content));
    fill(panel,
      h('div', { class: 'ai-head' }, h('h2', null, 'AI assistant'), button('×', hide, 'close', { 'aria-label': 'Close' })),
      picker.el, log,
      h('div', { class: 'row ai-actions' }, button('Explain the error', () => diagnose(false)), button('Fix the error', () => diagnose(true))),
      fixArea, ask.el);
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    ask.box.focus();
  }
  function hide() {
    if (panel.hidden) return;
    ask.close(false);
    picker.off();
    panel.hidden = true;
    fill(panel);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  }
  panel.addEventListener('keydown', (e) => e.key === 'Escape' && hide());
  const showButton = () => { toggle.hidden = !ai.settings().button; };
  ai.subscribe(showButton);
  showButton();
  shell.tools.prepend(toggle);
  shell.main.after(panel);
  return { show, hide, send, panel, toggle };
}
