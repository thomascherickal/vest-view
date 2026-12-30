/** Saves shortly after typing stops, and at once when the person leaves. */
export function autosaver(ctx, save, delay = 400) {
  let timer = null;
  const flush = () => {
    if (timer === null) return Promise.resolve();
    clearTimeout(timer);
    timer = null;
    return save();
  };
  const touch = () => {
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  };
  const hide = () => flush();
  ctx.win.addEventListener('pagehide', hide);
  ctx.win.document.addEventListener('visibilitychange', hide);
  ctx.onLeave(() => {
    flush();
    ctx.win.removeEventListener('pagehide', hide);
    ctx.win.document.removeEventListener('visibilitychange', hide);
  });
  return { touch, flush };
}
