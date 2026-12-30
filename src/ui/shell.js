import { h, fill, button, select } from '../core/dom.js';
import { THEMES, paintBrowserBar, setTheme } from '../core/theme.js';
import { link, siteList } from './links.js';

function header(app, install) {
  const themes = select(document.documentElement.dataset.theme, THEMES, {
    id: 'theme',
    onchange: (e) => setTheme(app.slug, e.target.value),
  });
  return h('header', { class: 'top' },
    h('a', { class: 'brand', href: '#/' },
      h('img', { src: './icons/digital-futurist-logo.jpg', alt: 'The Digital Futurist logo', width: 44, height: 44 }),
      h('span', { class: 'brand-name' }, app.name)),
    h('div', { class: 'tools' },
      install,
      h('label', { class: 'theme-pick' }, h('span', { class: 'sr' }, 'Theme'), themes),
      h('details', { class: 'menu' }, h('summary', { class: 'btn' }, 'About'),
        h('div', { class: 'menu-body' }, h('a', { href: '#/about' }, `About ${app.name}`), siteList()))));
}

const footer = () =>
  h('footer', { class: 'foot' },
    h('p', null, 'A free companion to ', link('RECRUITED', 'https://thomascherickal.com/recruited'), '. ',
      link('More free apps', 'https://thomascherickal.github.io/PWA-App-Store/')),
    siteList());

export function mountShell(root, app) {
  const nav = h('nav', { class: 'tabs', 'aria-label': 'Sections' });
  const banners = h('div', { class: 'banners' });
  const main = h('main', { id: 'main', tabindex: '-1' });
  const live = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  const toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
  const install = button('Install app', null, 'install', { hidden: true });
  const skip = h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); main.focus(); } }, 'Skip to content');
  fill(root, skip, header(app, install), nav, banners, main, footer(), live, toasts);
  paintBrowserBar();

  const items = [...(app.explain ? [{ path: 'explain', label: 'Explanation' }] : []), ...app.routes.filter((r) => r.label), ...(app.sampleView ? [{ path: 'sample-data', label: 'Sample Data' }] : []), { path: 'data', label: 'Your data' }, ...(app.ai ? [{ path: 'ai-settings', label: 'AI settings' }] : [])];
  return {
    main,
    tools: root.querySelector('.tools'),
    toasts,
    install,
    announce: (text) => {
      live.textContent = '';
      live.textContent = text;
    },
    setNav(current) {
      fill(nav, items.map((r) => h('a', { href: `#/${r.path}`, 'aria-current': r.path === current ? 'page' : undefined }, r.label)));
    },
    /** One line per topic; calling again with the same id replaces it. */
    banner(id, ...content) {
      banners.querySelector(`[data-id="${id}"]`)?.remove();
      if (content.length) banners.append(h('div', { class: 'banner', 'data-id': id }, content));
    },
  };
}
