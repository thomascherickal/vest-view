import { h, fill, button } from '../core/dom.js';
import { newId, dateStamp } from '../core/files.js';
import { checkOffer } from '../rules/check.js';
import { autosaver } from '../ui/autosave.js';
import { basics, extras } from './fields.js';
import { grantList } from './grants.js';
import { removeOffer } from './remove.js';
import { disclaimer } from './parts.js';

const blank = (now) => ({
  id: newId(), name: '', currency: 'USD', start: dateStamp(now), base: '', raise: '0', benefits: '', bonusKind: 'percent', bonus: '', guaranteed: false,
  signOn: '', signOnYear: 1, clawback: '', grants: [], answers: { kind: '', share: '', vesting: '', leave: '', sell: '', targets: '' }, createdAt: now,
});

export function editScreen(ctx, [id]) {
  const found = ctx.store.data.offers.find((o) => o.id === id);
  if (!found && id !== 'new') return [h('h1', null, 'That offer is gone'), h('a', { href: '#/' }, 'Back to your offers')];
  const draft = structuredClone(found ?? blank(ctx.now()));
  const saved = h('span', { class: 'lead', 'aria-live': 'polite' }, found ? 'Saved' : 'Not saved yet');
  const problems = h('div', { class: 'problems', 'aria-live': 'polite' });
  const showProblems = () => {
    const { errors } = checkOffer(draft);
    fill(problems, errors.length ? h('div', { class: 'note bad' }, h('p', null, 'Fix these to see the years:'), h('ul', null, errors.map((e) => h('li', null, e)))) : h('p', { class: 'note good' }, 'This offer is complete.'));
  };
  const save = () => ctx.store.update((d) => {
    const i = d.offers.findIndex((o) => o.id === draft.id);
    const record = { ...structuredClone(draft), updatedAt: ctx.now() };
    if (i < 0) d.offers.push(record);
    else d.offers[i] = { ...record, answers: d.offers[i].answers };
  }).then(() => {
    saved.textContent = 'Saved';
    if (!found && ctx.win.location.hash === '#/edit/new') ctx.win.history.replaceState(null, '', `#/edit/${draft.id}`);
  });
  const auto = autosaver(ctx, save);
  const touch = () => {
    saved.textContent = 'Saving';
    showProblems();
    auto.touch();
  };
  showProblems();
  const leave = async (to) => {
    auto.touch();
    await auto.flush();
    ctx.go(to);
  };
  return [
    h('div', { class: 'row spread' }, h('h1', null, found ? 'Edit offer' : 'New offer'), saved),
    h('form', { class: 'editor', onsubmit: (e) => e.preventDefault() },
      basics(draft, touch),
      extras(draft, touch),
      grantList(ctx, draft, touch),
      problems,
      h('div', { class: 'row' },
        button('See the years', () => leave(`years/${draft.id}`), 'primary big'),
        found ? button('Delete offer', async () => { await auto.flush(); removeOffer(ctx, draft.id); }, 'danger') : null)),
    disclaimer(),
  ];
}
