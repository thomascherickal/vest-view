import { h, button } from '../core/dom.js';
import { needsExport } from '../core/backup.js';

const PROBLEMS = {
  blocked: 'This browser is blocking storage (a private window?). Your work stays on screen, but it will not be kept. Export it from Your data.',
  full: 'Storage is full. Your text is still on screen. Export a backup from Your data, then free some space.',
  failed: 'That could not be saved. Your text is still on screen. Try again, or export a backup from Your data.',
};

export const storageBanner = (shell, kind) => shell.banner('storage', h('strong', null, 'Not saved. '), PROBLEMS[kind]);

export function exportBanner(shell, store, now) {
  if (!needsExport(store.data.meta, now)) return shell.banner('export');
  return shell.banner('export', 'You have changes that are not in a backup yet. ', h('a', { href: '#/data' }, 'Export them'), '.');
}

export function iosBanner(shell, slug, { userAgent, standalone, maxTouchPoints }, storage = globalThis.localStorage) {
  // iPadOS 13+ says Macintosh; only the touch screen gives it away.
  const ios = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  if (!ios || standalone) return;
  const key = `${slug}:ios-note`;
  try {
    if (storage.getItem(key)) return;
    storage.setItem(key, 'seen');
  } catch {
    /* private window: show it anyway */
  }
  shell.banner('ios', 'On iPhone and iPad, install first (Share, then Add to Home Screen) and then add your data. The installed app may not share storage with this Safari tab. ',
    button('Got it', () => shell.banner('ios')));
}

export function updateBanner(shell, reload) {
  shell.banner('update', 'Update ready. ', button('Reload', reload, 'primary'));
}

export function sampleBanner(shell, app, store) {
  const has = Object.keys(app.collections).some((name) => store.data[name].some((r) => r.sample));
  if (!has) return shell.banner('sample');
  const remove = () =>
    store.update((d) => {
      for (const name of Object.keys(app.collections)) d[name] = d[name].filter((r) => !r.sample);
      app.repair?.(d);
    }).then(() => shell.rerender?.());
  return shell.banner('sample', h('strong', null, 'Sample data. '), 'These entries are made up. ', button('Remove sample data', remove));
}
