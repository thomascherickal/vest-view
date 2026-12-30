/** Builds DOM nodes. User text only ever becomes text nodes, never markup. */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'value') el.value = value;
    else if (key === 'checked') el.checked = true;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  if (tag === 'select' && props?.value !== undefined) el.value = props.value;
  return el;
}

export const fill = (el, ...children) => {
  el.replaceChildren(...children.flat(Infinity).filter(Boolean));
  return el;
};

let ids = 0;
/** A labelled control with an optional hint. */
export function field(label, control, hint) {
  if (!control.id) control.id = `f${++ids}`;
  const note = hint ? h('p', { class: 'hint', id: `${control.id}-hint` }, hint) : null;
  if (note) control.setAttribute('aria-describedby', note.id);
  return h('div', { class: 'field' }, h('label', { for: control.id }, label), note, control);
}

export const button = (label, onclick, kind = '', extra = {}) =>
  h('button', { type: 'button', class: `btn ${kind}`.trim(), onclick, ...extra }, label);

export function select(value, options, props = {}) {
  const items = options.map((o) => (Array.isArray(o) ? o : [o, o]));
  return h('select', { ...props, value }, items.map(([v, label]) => h('option', { value: v }, label)));
}
