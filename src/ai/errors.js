/** The last error the app met, kept in memory so "Explain the error" and "Fix the error" can use it. No imports. */
let last = null;

export function recordError(kind, message, detail = '') {
  last = { kind, message: String(message ?? ''), detail: String(detail), at: Date.now() };
  return last;
}
export const lastError = () => last;
export const clearError = () => { last = null; };

/** The only fixes that exist. A model's reply may name one; anything else is ignored. */
export const FIXES = new Map([
  ['retry', 'Send your last question again'],
  ['free_model', 'Switch to the free model router (openrouter/free)'],
  ['open_settings', 'Open AI settings to check your OpenRouter key'],
  ['reload', 'Reload the page'],
  ['repair_data', 'Check and repair your saved data'],
  ['export_data', 'Open Your data to export a backup'],
]);
export const safeFix = (name) => (typeof name === 'string' && FIXES.has(name) ? name : '');

const CREDITS = 'https://openrouter.ai/settings/credits';
const RULES = [
  [(e) => /^(401|403)$/.test(e.detail), 'The OpenRouter key was refused',
    'OpenRouter did not accept your key. It may be mistyped, removed, or out of its spending limit. Paste it again in AI settings, or make a new one at openrouter.ai.', 'open_settings'],
  [(e) => e.detail === '402', 'OpenRouter needs credits',
    `That model is paid and your OpenRouter account has no credits left for it. Add credits at ${CREDITS}, or switch to a free model.`, 'free_model'],
  [(e) => e.detail === '429', 'Too many requests',
    'OpenRouter is rate limiting you. Free models allow about 20 requests a minute and 50 a day. Wait a minute, or switch to the free model router.', 'free_model'],
  [(e) => e.detail === 'nokey', 'No OpenRouter key yet',
    'The assistant needs your own OpenRouter key. Open AI settings, press Connect with OpenRouter or paste a key, then ask again.', 'open_settings'],
  [(e) => e.detail === '0' || /Failed to fetch|NetworkError|Load failed/i.test(e.message), 'No connection',
    'The app could not reach OpenRouter. Check that you are online, then send the question again. The rest of the app works offline.', 'retry'],
  [(e) => e.detail === 'full' || /Quota/i.test(e.message), 'Storage is full',
    'The browser has no room left to save. Export a backup from Your data, then free some space by deleting old entries.', 'export_data'],
  [(e) => e.detail === 'blocked', 'Storage is blocked',
    'This browser is not letting the app save, often because it is a private window. Export your work from Your data before you close the tab.', 'export_data'],
  [(e) => e.kind === 'import', 'That backup file could not be read',
    'Nothing was changed. Choose a backup file this app exported (it ends in .json), and do not edit it by hand.', 'export_data'],
  [(e) => e.detail === 'failed', 'A save did not work',
    'Your text is still on screen. Reloading the page usually clears this; export a backup first to be safe.', 'reload'],
];

/** The built-in explanation, used offline, without a key, or when the model cannot answer. */
export function localDiagnosis(error) {
  const rule = RULES.find(([test]) => test(error));
  if (rule) return { title: rule[1], text: rule[2], fix: rule[3] };
  return { title: 'Something went wrong', text: `The app said: ${error.message.slice(0, 300)}. Reloading the page usually helps; your saved data stays.`, fix: 'reload' };
}

/** Errors the browser itself reports: code that threw, or a promise nobody caught. */
export function watchErrors(win) {
  win.addEventListener('error', (e) => recordError('script', e.message ?? 'Script error'));
  win.addEventListener('unhandledrejection', (e) => recordError('promise', e.reason?.message ?? String(e.reason)));
}
