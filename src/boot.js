import { fill } from './core/dom.js';
import { createStore } from './core/store.js';
import { createToaster } from './core/toast.js';
import { registerWorker } from './core/sw-register.js';
import { setTheme } from './core/theme.js';
import { mountShell } from './ui/shell.js';
import * as banners from './ui/banners.js';
import { dataScreen } from './ui/data-screen.js';
import { aboutScreen } from './ui/about-screen.js';
import { explainRoute } from './ui/explain.js';
import { sampleRoute } from './ui/sample-screen.js';
import { aiRoute, mountAi } from './ai/index.js';

const BUILT_IN = [{ path: 'data', render: dataScreen }, { path: 'about', render: aboutScreen }];

export function parseHash(hash) {
  const [path = '', ...params] = hash.replace(/^#\/?/, '').split('/');
  return { path, params: params.map(decodeURIComponent) };
}

export async function boot(app, { root = document.getElementById('app'), win = window, now = Date.now, landing, ...storeOptions } = {}) {
  setTheme(app.slug, document.documentElement.dataset.theme);
  const shell = mountShell(root, app);
  const channel = win.BroadcastChannel ? new win.BroadcastChannel(app.slug) : undefined;
  const storage = win.navigator.storage;
  const store = await createStore(app, {
    now, channel,
    persist: storage?.persist?.bind(storage),
    onError: (kind) => banners.storageBanner(shell, kind),
    ...storeOptions,
  });
  if (store.blocked) banners.storageBanner(shell, 'blocked');
  const ctx = { app, store, now, win, shell, toast: createToaster(shell.toasts), announce: shell.announce };
  const cleanups = [];
  ctx.onLeave = (fn) => cleanups.push(fn);
  ctx.go = (to) => {
    if (win.location.hash === `#/${to}`) ctx.rerender();
    else win.location.hash = `#/${to}`;
  };
  ctx.rerender = () => {
    cleanups.splice(0).forEach((fn) => fn());
    const { path, params } = parseHash(win.location.hash);
    const extra = [...(app.ai ? [aiRoute] : []), ...(app.explain ? [explainRoute] : []), ...(app.sampleView ? [sampleRoute] : [])];
    const route = [...app.routes, ...BUILT_IN, ...extra].find((r) => r.path === path) ?? app.routes[0];
    shell.setNav(route.path);
    fill(shell.main, route.render(ctx, params));
  };
  shell.rerender = ctx.rerender;
  if (app.ai) ctx.assistant = mountAi(ctx);

  const chrome = () => {
    banners.exportBanner(shell, store, now());
    banners.sampleBanner(shell, app, store, now);
  };
  store.subscribe(chrome);
  chrome();
  win.addEventListener('hashchange', () => {
    ctx.rerender();
    shell.main.focus({ preventScroll: true });
    win.scrollTo?.(0, 0);
  });
  channel?.addEventListener?.('message', () => {
    // Another tab saved something: redraw, unless the person is typing here.
    if (!/INPUT|TEXTAREA|SELECT/.test(win.document.activeElement?.tagName)) store.refresh().then(ctx.rerender);
  });
  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    shell.install.hidden = false;
    shell.install.onclick = () => {
      shell.install.hidden = true;
      event.prompt();
    };
  });
  banners.iosBanner(shell, app.slug, { userAgent: win.navigator.userAgent, standalone: win.navigator.standalone, maxTouchPoints: win.navigator.maxTouchPoints }, win.localStorage);
  registerWorker((reload) => banners.updateBanner(shell, reload), { sw: win.navigator.serviceWorker, reload: () => win.location.reload() });
  // A fresh visit (no address at all) opens the landing pane; an explicit #/ still opens the main screen.
  if (landing && app.explain && !win.location.hash) win.history.replaceState(null, '', `#/${landing}`);
  ctx.rerender();
  return ctx;
}
