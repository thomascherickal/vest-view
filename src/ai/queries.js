/**
 * The typing box: the text box, a drop-down of questions and Send. The drop-down lists the app's ten sample
 * questions (app.ai.queries), then your saved ones (localStorage `<slug>:ai-queries`), each with a Remove button.
 * It closes on Escape, on a click outside, or when you pick one.
 */
import { h, fill, button } from '../core/dom.js';

export function askBox(ctx, onSend) {
  const { app, ai } = ctx;
  const box = h('textarea', { id: 'ai-question', class: 'ai-input', rows: 2, 'aria-label': 'Your question', placeholder: 'Ask about this screen or your data' });
  const menu = h('div', { class: 'ai-menu', id: 'ai-questions', hidden: true });
  const toggle = button('▾', () => (menu.hidden ? open() : close(true)), 'ai-more', {
    'aria-label': 'Sample questions', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': 'ai-questions',
  });
  const saved = () => ai.saved.get('queries', []);
  const keep = (list) => ai.saved.set('queries', list);

  const outside = (e) => {
    if (!menu.contains(e.target) && !toggle.contains(e.target)) close(false);
  };
  function close(focusToggle) {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', outside, true);
    if (focusToggle) toggle.focus();
  }
  const pick = (text) => {
    box.value = text;
    close(false);
    box.focus();
  };
  const option = (text, remove) => h('li', { role: 'option', tabindex: '-1', 'aria-selected': 'false', onclick: () => pick(text) },
    h('span', null, text), remove);
  const removeButton = (i, text) => button('×', (e) => {
    e.stopPropagation();
    keep(saved().filter((_, j) => j !== i));
    draw('.ai-save');
  }, 'close', { 'aria-label': `Remove saved question: ${text}` });
  const save = () => {
    const text = box.value.trim();
    if (text && !saved().includes(text)) keep([...saved(), text]);
    draw('.ai-save');
  };
  function draw(focus) {
    const mine = saved();
    fill(menu,
      h('ul', { role: 'listbox', 'aria-label': 'Sample questions' }, app.ai.queries.map((q) => option(q))),
      h('p', { class: 'ai-menu-head' }, 'Your saved questions'),
      mine.length
        ? h('ul', { role: 'listbox', 'aria-label': 'Your saved questions' }, mine.map((q, i) => option(q, removeButton(i, q))))
        : h('p', { class: 'hint' }, 'None yet. Type a question in the box, then save it here.'),
      button('Save this question', save, 'ai-save'));
    menu.querySelector(focus)?.focus();
  }
  function open() {
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    draw('[role="option"]');
    document.addEventListener('click', outside, true);
  }
  menu.addEventListener('keydown', (e) => {
    const options = [...menu.querySelectorAll('[role="option"]')];
    const at = options.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      e.stopPropagation();
      close(true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      options[(at + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length].focus();
    } else if ((e.key === 'Enter' || e.key === ' ') && at >= 0) {
      e.preventDefault();
      pick(options[at].firstChild.textContent);
    }
  });
  const send = () => {
    const text = box.value.trim();
    if (!text) return;
    box.value = '';
    onSend(text);
  };
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  const el = h('div', { class: 'ai-ask' }, h('div', { class: 'ai-ask-row' }, box, toggle, button('Send', send, 'primary')), menu);
  return { el, box, close };
}
