// Runs before first paint so the chosen theme never flashes. Plain script, not a module.
(() => {
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem(`${root.dataset.app}:theme`);
    if (saved) root.dataset.theme = saved;
  } catch {
    /* private window: keep the default */
  }
})();
