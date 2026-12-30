import { h, fill, button } from '../core/dom.js';
import { newId } from '../core/files.js';
import { bound, labelled, picker } from './fields.js';

const fresh = (type) => ({ id: newId(), type, units: '', price: '', strike: '', months: '48', cliff: '12', freq: 'quarterly', split: '', discount: '50' });
const FREQUENCIES = [['monthly', 'Monthly'], ['quarterly', 'Quarterly'], ['yearly', 'Yearly'], ['custom', 'Custom split by year']];

function grantCard(draft, grant, index, touch, redraw, remove) {
  const options = grant.type === 'options';
  const custom = grant.freq === 'custom';
  return h('fieldset', { class: 'card grant' },
    h('legend', null, `Grant ${index + 1}: ${options ? 'Options' : 'RSUs'}`),
    h('div', { class: 'pairs' },
      labelled('Type', picker(grant, 'type', [['rsu', 'RSUs'], ['options', 'Options']], touch, redraw), options ? 'options' : 'rsu'),
      labelled('Units', bound(grant, 'units', touch), 'units'),
      labelled(options ? "Today's price per share" : 'Price per unit', bound(grant, 'price', touch), 'price'),
      options ? labelled('Strike price', bound(grant, 'strike', touch), 'strike') : null,
      labelled('Vests', picker(grant, 'freq', FREQUENCIES, touch, redraw), 'freq'),
      custom
        ? labelled('Percent each year', bound(grant, 'split', touch, { numeric: false, placeholder: '5, 15, 40, 40' }), 'split')
        : [labelled('Vesting months', bound(grant, 'months', touch), 'months'), labelled('Cliff months', bound(grant, 'cliff', touch), 'cliff')],
      labelled('Discount for caution, percent', bound(grant, 'discount', touch), 'discount')),
    button(`Remove grant ${index + 1}`, () => remove(index), 'danger'));
}

export function grantList(ctx, draft, touch) {
  const list = h('div');
  const redraw = () => fill(list, draft.grants.map((g, i) => grantCard(draft, g, i, touch, redraw, remove)));
  function remove(index) {
    const [gone] = draft.grants.splice(index, 1);
    redraw();
    touch();
    ctx.toast('Grant removed.', () => {
      if (!list.isConnected) return restore(index, gone);
      draft.grants.splice(index, 0, gone);
      redraw();
      return touch();
    });
  }
  // The person has left the editor, so put the grant back into what is stored.
  const restore = async (index, gone) => {
    await ctx.store.update((d) => d.offers.find((o) => o.id === draft.id)?.grants.splice(index, 0, gone));
    ctx.rerender();
  };
  const add = (type) => () => {
    draft.grants.push(fresh(type));
    redraw();
    touch();
    list.lastElementChild.querySelector('input').focus();
  };
  redraw();
  return h('section', null, h('h2', null, 'Equity grants'), list,
    h('div', { class: 'row' }, button('Add RSUs', add('rsu')), button('Add options', add('options'))));
}
