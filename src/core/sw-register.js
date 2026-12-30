/** Registers the service worker and offers a reload only when the person asks for it. */
export async function registerWorker(onUpdate, { sw = globalThis.navigator?.serviceWorker, reload } = {}) {
  if (!sw) return null;
  let asked = false;
  sw.addEventListener('controllerchange', () => {
    if (asked) reload();
  });
  const offer = (worker) =>
    onUpdate(() => {
      asked = true;
      worker.postMessage('skipWaiting');
    });
  try {
    const registration = await sw.register('./sw.js', { scope: './' });
    if (registration.waiting && sw.controller) offer(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && sw.controller) offer(worker);
      });
    });
    return registration;
  } catch {
    return null;
  }
}
