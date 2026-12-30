import { describe, it, expect, vi } from 'vitest';
import { setTheme } from '../../src/core/theme.js';
import { registerWorker } from '../../src/core/sw-register.js';
import { tick } from './toy.js';

describe('theme', () => {
  it('remembers the choice under this app only', () => {
    document.documentElement.style.setProperty('--bg', '#123456');
    expect(setTheme('toy-app', 'light')).toBe('light');
    expect(localStorage.getItem('toy-app:look')).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]').content).toBe('#123456');
    document.documentElement.style.removeProperty('--bg');
  });
  it('falls back to professional, even without storage', () => {
    expect(setTheme('toy-app', 'nope', { setItem: () => { throw new Error(); } })).toBe('professional');
  });
  it('applies the saved theme before first paint', async () => {
    document.documentElement.dataset.app = 'toy-app';
    localStorage.setItem('toy-app:look', 'techno');
    await import('../../src/core/theme-boot.js?saved');
    expect(document.documentElement.dataset.theme).toBe('techno');
    localStorage.clear();
    await import('../../src/core/theme-boot.js?none');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error(); });
    await import('../../src/core/theme-boot.js?blocked');
    expect(document.documentElement.dataset.theme).toBe('techno');
  });
});

const worker = () => {
  const w = new EventTarget();
  w.postMessage = vi.fn();
  return w;
};
const container = (registration) => Object.assign(new EventTarget(), { controller: {}, register: vi.fn(async () => registration) });

describe('service worker registration', () => {
  it('registers with a relative path and offers a waiting update', async () => {
    const waiting = worker();
    const registration = Object.assign(new EventTarget(), { waiting });
    const sw = container(registration);
    const reload = vi.fn();
    const onUpdate = vi.fn();
    await registerWorker(onUpdate, { sw, reload });
    expect(sw.register).toHaveBeenCalledWith('./sw.js', { scope: './' });
    sw.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
    onUpdate.mock.calls[0][0]();
    expect(waiting.postMessage).toHaveBeenCalledWith('skipWaiting');
    sw.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalled();
  });
  it('offers an update that installs later, but not on first install', async () => {
    const registration = Object.assign(new EventTarget(), { installing: worker() });
    const sw = container(registration);
    const onUpdate = vi.fn();
    await registerWorker(onUpdate, { sw });
    registration.dispatchEvent(new Event('updatefound'));
    const installing = registration.installing;
    installing.dispatchEvent(new Event('statechange'));
    installing.state = 'installed';
    installing.dispatchEvent(new Event('statechange'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    sw.controller = null;
    installing.dispatchEvent(new Event('statechange'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    registration.installing = null;
    registration.dispatchEvent(new Event('updatefound'));
    await tick();
  });
  it('does nothing where unsupported or refused', async () => {
    expect(await registerWorker(() => {}, { sw: null })).toBeNull();
    const sw = Object.assign(new EventTarget(), { register: async () => { throw new Error('no'); } });
    expect(await registerWorker(() => {}, { sw })).toBeNull();
    expect(await registerWorker(() => {})).toBeNull();
  });
});
