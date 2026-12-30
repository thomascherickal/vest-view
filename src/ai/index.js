/**
 * The AI assistant, shared by every RECRUITED app. How an app opts in: add an `ai` field to src/app/app.js, nothing else:
 *
 *   ai: {
 *     queries: ['ten', 'sample', 'questions', ...],   // shown in the typing box's drop-down
 *     context: (data) => 'a short summary of the saved data',  // optional, sent when screen sharing is on
 *   }
 *
 * boot.js then adds the "AI settings" tab (route `ai-settings`) and calls mountAi, which docks the assistant beside the
 * page and puts an "AI" button in the header that jumps to it. Without the field the app has no AI at all. Everything
 * goes to openrouter.ai with the person's own key (localStorage `<slug>:ai-key`, never exported); offline the rest of the app works as before.
 */
import { createAi } from './state.js';
import { mountSidebar } from './sidebar.js';
import { aiSettingsScreen } from './settings-screen.js';
import { finishSignIn } from './connect.js';
import { recordError, watchErrors } from './errors.js';

export { recordError };
export const aiRoute = { path: 'ai-settings', label: 'AI settings', render: aiSettingsScreen };

export function mountAi(ctx) {
  ctx.ai = createAi(ctx);
  watchErrors(ctx.win);
  const sidebar = mountSidebar(ctx);
  // Back from OpenRouter's sign-in page with ?code=: swap it for a key.
  const done = finishSignIn(ctx.win, ctx.app.slug, ctx.ai.fetch).then((key) => {
    if (!key) return;
    ctx.ai.setKey(key);
    ctx.toast('Connected to OpenRouter. Your key is saved on this device.');
    ctx.go('ai-settings');
  }).catch((error) => {
    recordError('ai', error.message, error.status);
    ctx.toast(`Could not connect to OpenRouter: ${error.message}`);
  });
  return { sidebar, done };
}
