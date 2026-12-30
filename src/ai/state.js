/** The assistant's settings, key, model list and calls for one app, shared by the sidebar and AI settings. */
import { local, redact } from './local.js';
import { limits } from './limits.js';
import { ask } from './fallback.js';
import { ROUTER } from './rank.js';
import { catalog, chat } from './openrouter.js';
import { recordError, lastError, localDiagnosis, FIXES } from './errors.js';

export const DEFAULTS = { model: ROUTER, freeOnly: true, share: true, length: 'normal' };
const LENGTHS = { short: ' Keep this reply short: at most 80 words.', normal: '', long: ' You may write up to 500 words when it helps.' };
const TURNS = 10; // turns of history kept and sent
const SCREEN = 6000; // characters of the screen sent
const EXPLAIN = 'You help someone who does not write code. Explain an error from a small web app in plain, friendly words: what happened, why, and what to do. No code, no jargon, at most 120 words.';
const CHOOSE = `Choose the one safest fix for an error in a small web app. Reply with its name only, one of: ${[...FIXES.keys()].join(', ')}.`;

export const systemPrompt = (app, length = 'normal') =>
  `You are the assistant inside ${app.name}, a free offline app that goes with the book RECRUITED. ${app.about} Answer in plain, friendly words, at most 200 words unless asked.${LENGTHS[length]}`;

export function createAi(ctx) {
  const { app, win, shell, store } = ctx;
  const saved = local(app.slug, win.localStorage);
  const listeners = new Set();
  const fetch = (...args) => win.fetch(...args);
  const changed = (what) => listeners.forEach((fn) => fn(what));
  const ai = {
    saved,
    fetch,
    // `button` (the old "Show the assistant button") is dropped on read, so the next save forgets it.
    settings: () => { const { button, ...kept } = { ...DEFAULTS, ...saved.get('settings', {}) }; return kept; },
    save(patch) {
      saved.set('settings', { ...ai.settings(), ...patch });
      changed();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    key: () => saved.get('key', ''),
    setKey(value) {
      saved.set('key', value || undefined);
      changed();
    },
    online: () => win.navigator.onLine !== false,
    models: (force = false) => catalog(saved, fetch, Date.now(), force).then((list) => { changed('models'); return list; }),
    history: () => saved.get('history', []),
    clearHistory: () => { saved.set('history'); changed('history'); },
    /** The model's reply, switching models on a rate limit. Failures are kept for "Explain the error". */
    async call(messages, notify, keep = true) {
      const key = ai.key();
      const tryModel = (model) => chat({ fetch, key, model, messages, referer: win.location.origin, title: app.name });
      try {
        return await ask(tryModel, ai.settings().model, { limits: limits(saved), catalog: () => ai.models().catch(() => ({ free: [], paid: [] })), notify, now: Date.now, freeOnly: ai.settings().freeOnly });
      } catch (error) {
        const message = redact(error.message, key);
        if (keep) recordError('ai', message, error.status);
        throw Object.assign(new Error(message), { status: error.status });
      }
    },
    /** The messages for one question: the system prompt, the screen if shared, the last ten turns, the question. */
    messages(question) {
      const { share, length } = ai.settings();
      const key = ai.key();
      let system = systemPrompt(app, length);
      if (share) {
        const screen = (shell.main.innerText ?? shell.main.textContent).trim().slice(0, SCREEN);
        system += `\n\nWhat the person sees on screen now:\n${redact(screen, key)}`;
        const summary = app.ai.context?.(store.data);
        if (summary) system += `\n\nA summary of their data: ${redact(summary, key)}`;
      }
      return [{ role: 'system', content: system }, ...ai.history(), { role: 'user', content: redact(question, key) }];
    },
    async send(question, notify) {
      const reply = await ai.call(ai.messages(question), notify);
      const turns = [...ai.history(), { role: 'user', content: redact(question, ai.key()) }, { role: 'assistant', content: reply }];
      saved.set('history', turns.slice(-TURNS * 2));
      return reply;
    },
    /** {title, text, fix, source} for the last error: from the model when it can, else the built-in rules. */
    async diagnose(wantFix, notify) {
      const found = lastError();
      if (!found) return null;
      const error = { ...found, message: redact(found.message, ai.key()) };
      const base = localDiagnosis(error);
      if (!ai.online() || !ai.key()) return { ...base, source: 'Built-in help (no internet connection or no key, so no AI was asked)' };
      const said = `Kind: ${error.kind}\nCode: ${error.detail}\nMessage: ${error.message}`;
      try {
        const reply = await ai.call([{ role: 'system', content: wantFix ? CHOOSE : EXPLAIN }, { role: 'user', content: said }], notify, false);
        if (!wantFix) return { ...base, text: reply, source: 'Explained by AI' };
        // Only a fix from the list is ever used; any other answer leaves the built-in choice.
        const chosen = [...FIXES.keys()].find((name) => reply.toLowerCase().includes(name));
        return chosen ? { ...base, fix: chosen, source: 'Fix chosen by AI' } : { ...base, source: 'Built-in fix (the AI did not name a safe one)' };
      } catch {
        return { ...base, source: 'Built-in help (the AI could not answer)' };
      }
    },
  };
  return ai;
}
