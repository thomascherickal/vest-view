import { h, button } from './dom.js';

/** A message with an optional Undo, shown for ten seconds. */
export function createToaster(host, wait = 10000) {
  let timer;
  const clear = () => {
    clearTimeout(timer);
    host.replaceChildren();
  };
  return (message, undo) => {
    clear();
    const action = undo ? button('Undo', () => { clear(); undo(); }, 'primary') : null;
    host.append(h('div', { class: 'toast' }, h('span', null, message), action ?? ''));
    timer = setTimeout(clear, wait);
  };
}
