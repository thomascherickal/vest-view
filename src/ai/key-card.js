/** The OpenRouter key in AI settings: type or paste it, or connect in one click. It is kept on this device only. */
import { h, button, field } from '../core/dom.js';
import { checkKey } from './openrouter.js';
import { signInAddress } from './connect.js';
import { redact } from './local.js';
import { recordError } from './errors.js';
import { OFFLINE } from './sidebar.js';

export function keyCard(ctx) {
  const { ai, app, win } = ctx;
  const input = h('input', { id: 'ai-key', type: 'password', autocomplete: 'off', spellcheck: 'false', value: ai.key() });
  const status = h('p', { class: 'hint', role: 'status' });
  const say = (text) => { status.textContent = text; };
  const reveal = button('Show', () => {
    const hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password';
    reveal.textContent = hidden ? 'Hide' : 'Show';
  }, '', { 'aria-controls': 'ai-key' });
  const online = () => ai.online() || say(OFFLINE);

  const save = () => {
    ai.setKey(input.value.trim());
    say(input.value.trim() ? 'Saved on this device only. It is never put in a backup.' : 'There is no key to save.');
  };
  const test = async () => {
    if (!online()) return;
    say('Checking the key with OpenRouter...');
    try {
      say(await checkKey(ai.fetch, input.value.trim()));
    } catch (error) {
      const message = redact(error.message, input.value.trim());
      recordError('ai', message, error.status);
      say(message);
    }
  };
  const remove = () => {
    ai.setKey('');
    input.value = '';
    say('The key was removed from this device.');
  };
  const connect = async () => {
    if (online()) win.location.assign(await signInAddress(win, app.slug));
  };

  return h('section', { class: 'card' }, h('h2', null, 'Your OpenRouter key'),
    h('p', null, 'Press Connect, sign in to OpenRouter and approve: the key comes back to this app by itself. Or paste a key you made at openrouter.ai/settings/keys.'),
    button('Connect with OpenRouter', connect, 'primary'),
    field('OpenRouter API key', input, 'Kept in this browser only, never exported, and sent only to openrouter.ai.'),
    h('div', { class: 'row' }, reveal, button('Save key', save, 'primary'), button('Test key', test), button('Remove key', remove, 'danger')),
    status);
}
