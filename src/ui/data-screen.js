import { h, button, field, fill } from '../core/dom.js';
import { makeExport, readImport, applyImport } from '../core/backup.js';
import { download, dateStamp } from '../core/files.js';
import { freshDoc } from '../core/schema.js';

export function exportNow(ctx) {
  const { app, store, now } = ctx;
  download(`${app.slug}-backup-${dateStamp(now())}.json`, makeExport(app, store.data, now()));
  return store.markExported();
}

function importSection(ctx) {
  const found = h('div', { class: 'stack', 'aria-live': 'polite' });
  const apply = async (data, mode) => {
    await ctx.store.update((doc) => applyImport(ctx.app, doc, data, mode));
    ctx.toast(mode === 'merge' ? 'Backup merged.' : 'Your data was replaced.');
    ctx.rerender();
  };
  const read = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const result = readImport(ctx.app, await file.text());
    if (result.error) return fill(found, h('p', { class: 'note bad', role: 'alert' }, result.error));
    return fill(found,
      h('p', null, 'Found: ', result.counts.map(([name, n]) => `${n} ${name}`).join(', '), '.'),
      h('div', { class: 'row' },
        button('Merge', () => apply(result.data, 'merge'), 'primary'),
        button('Replace', () => apply(result.data, 'replace'), 'danger')));
  };
  return h('section', { class: 'card' }, h('h2', null, 'Import a backup'),
    field('Backup file', h('input', { type: 'file', accept: '.json,application/json', onchange: read })), found);
}

function deleteSection(ctx) {
  const typed = h('input', { autocomplete: 'off', oninput: () => { go.disabled = typed.value.trim() !== 'DELETE'; } });
  const go = button('Delete all my data', async () => {
    await ctx.store.update((doc) => Object.assign(doc, freshDoc(ctx.app)));
    await ctx.store.update((doc) => { doc.meta = {}; }, { quiet: true });
    ctx.toast('All your data was deleted.');
    ctx.go('');
  }, 'danger', { disabled: true });
  return h('section', { class: 'card' }, h('h2', null, 'Delete everything'),
    h('p', null, 'This cannot be undone. Save a copy first.'),
    button('Export first', () => exportNow(ctx)),
    field('Type DELETE to confirm', typed), go);
}

export function dataScreen(ctx) {
  return [
    h('h1', null, 'Your data'),
    h('p', { class: 'lead' }, 'It lives only in this browser. Nothing is sent anywhere.'),
    h('section', { class: 'card' }, h('h2', null, 'Export a backup'),
      h('p', null, 'One file with everything in it.'), button('Export my data', () => exportNow(ctx), 'primary')),
    importSection(ctx),
    deleteSection(ctx),
  ];
}
