/** The "AI settings" screen, added to every app that has an `ai` field. */
import { h, button, field, select } from '../core/dom.js';
import { modelPicker } from './picker.js';
import { keyCard } from './key-card.js';

export const WARNING = [
  'Heavy AI use costs money unless you stay on the free models.',
  'Free models are limited by OpenRouter: about 20 requests a minute and 50 a day (more after you buy credits).',
  'Paid models charge your OpenRouter credits for every message. When every free model is busy and Only show free models is off, the assistant may try the three cheapest paid models, which uses credits if you have any. With it on, it never switches to a paid model.',
];

function check(ctx, name, text) {
  const box = h('input', { type: 'checkbox', checked: ctx.ai.settings()[name], onchange: (e) => ctx.ai.save({ [name]: e.target.checked }) });
  return h('label', { class: 'check' }, box, text);
}

export function aiSettingsScreen(ctx) {
  const { ai } = ctx;
  const picker = modelPicker(ctx, 'ai-model');
  ctx.onLeave(picker.off);
  const length = select(ai.settings().length, [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']], {
    onchange: (e) => ai.save({ length: e.target.value }),
  });
  const done = h('p', { class: 'hint', role: 'status' });
  return [
    h('h1', null, 'AI settings'),
    h('div', { class: 'note warn ai-warning', role: 'note' }, h('strong', null, 'Costs and limits. '), WARNING.join(' ')),
    keyCard(ctx),
    h('section', { class: 'card' }, h('h2', null, 'Model'), picker.el, check(ctx, 'freeOnly', 'Only show free models')),
    h('section', { class: 'card' }, h('h2', null, 'What the assistant sees and says'),
      check(ctx, 'share', 'Share the current screen with the assistant'),
      h('p', { class: 'hint' }, 'When this is off, only your question is sent.'),
      field('Reply length', length),
      check(ctx, 'button', 'Show the assistant button')),
    h('section', { class: 'card' }, h('h2', null, 'Chat history'),
      h('p', null, 'The last ten questions and answers are kept on this device so the assistant can follow the conversation.'),
      button('Clear chat history', () => {
        ai.clearHistory();
        done.textContent = 'Chat history cleared.';
      }, 'danger'), done),
  ];
}
