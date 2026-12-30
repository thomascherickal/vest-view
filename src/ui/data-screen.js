import { h, button, field, fill } from '../core/dom.js';
import { makeExport, readImport, applyImport } from '../core/backup.js';
import { download, dateStamp } from '../core/files.js';
import { freshDoc } from '../core/schema.js';
import { recordError } from '../ai/errors.js';
import { local, FORGET } from '../ai/local.js';
import { sampleAction, setSampleState, toggleSample } from './sample-data.js';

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
    if (result.error) {
      recordError('import', result.error, 'import');
      return fill(found, h('p', { class: 'note bad', role: 'alert' }, result.error));
    }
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
    setSampleState(ctx.app.slug, null); // before saving, which redraws the banner
    await ctx.store.update((doc) => Object.assign(doc, freshDoc(ctx.app)));
    await ctx.store.update((doc) => { doc.meta = {}; }, { quiet: true });
    const ai = local(ctx.app.slug);
    FORGET.forEach((name) => ai.set(name));
    ctx.ai?.clearHistory(); // the docked assistant redraws without the old conversation
    ctx.toast('All your data was deleted.');
    ctx.go('');
  }, 'danger', { disabled: true });
  return h('section', { class: 'card' }, h('h2', null, 'Delete everything'),
    h('p', null, 'This cannot be undone. Save a copy first.'),
    button('Export first', () => exportNow(ctx)),
    field('Type DELETE to confirm', typed), go);
}

function sampleSection(ctx) {
  const [action, label] = sampleAction(ctx.app, ctx.store.data);
  return h('section', { class: 'card' }, h('h2', null, 'Sample data'),
    h('p', null, 'Made-up entries to try the app with. They are marked, and you can remove them at any time.'),
    button(label, () => toggleSample(ctx, action).then(ctx.rerender)));
}

const PRIVACY = 'It lives only in this browser. Nothing is sent anywhere';
export function dataScreen(ctx) {
  return [
    h('h1', null, 'Your data'),
    h('p', { class: 'lead' }, ctx.app.ai ? `${PRIVACY}, except the questions you send to the AI assistant, if you set it up.` : `${PRIVACY}.`),
    h('section', { class: 'card' }, h('h2', null, 'Export a backup'),
      h('p', null, 'One file with everything in it.'), button('Export my data', () => exportNow(ctx), 'primary')),
    importSection(ctx),
    sampleSection(ctx),
    deleteSection(ctx),
  ];
}
