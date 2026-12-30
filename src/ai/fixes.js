/**
 * What each safe fix does (like gui/fixes.py). Only these exist: a fix name comes from errors.FIXES, chosen by the
 * built-in rules or checked against that list, and runs only when the person presses its button.
 */
import { ROUTER } from './rank.js';

const RUN = {
  retry: (ctx, ui) => (ui.last ? ui.send() : ui.note('There is no question to send again yet.')),
  free_model: (ctx, ui) => {
    ctx.ai.save({ model: ROUTER });
    ui.note('Switched to the free model router. Send your question again.');
  },
  open_settings: (ctx, ui) => {
    ui.hide();
    ctx.go('ai-settings');
    setTimeout(() => document.getElementById('ai-key')?.focus(), 50); // after the route has drawn and focused main
  },
  reload: (ctx) => ctx.win.location.reload(),
  repair_data: (ctx, ui) => ctx.store.update((d) => { ctx.app.repair?.(d); }).then(() => {
    ctx.rerender();
    ui.note('Your data was checked and repaired.');
  }),
  export_data: (ctx, ui) => {
    ui.hide();
    ctx.go('data');
  },
};

/** Anything not in the list, "constructor" included, does nothing. */
export const runFix = (ctx, name, ui) => (Object.hasOwn(RUN, name) ? RUN[name](ctx, ui) : undefined);
