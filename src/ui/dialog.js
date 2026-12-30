import { h, button } from '../core/dom.js';

/** A small modal with its own choices. Escape or Cancel closes it. */
export function choose(title, body, choices) {
  const dialog = h('dialog', { 'aria-label': title });
  const close = () => {
    dialog.close?.();
    dialog.remove();
  };
  dialog.addEventListener('cancel', close);
  dialog.append(h('h2', null, title), body, h('div', { class: 'stack choices' }, choices(close), button('Cancel', close)));
  document.body.append(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute('open', '');
  return dialog;
}
