export const THEMES = [
  ['dark', 'Dark'],
  ['light', 'Light'],
  ['playful', 'Playful'],
  ['professional', 'Professional'],
  ['artistic', 'Artistic'],
  ['techno', 'Techno'],
];

/** Match the browser's own bar to the page colour, on load and on every change. */
export function paintBrowserBar() {
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
}

// Saved under "<slug>:look"; the older "<slug>:theme" key is ignored, so everyone starts once on Professional.
export function setTheme(slug, theme, storage = globalThis.localStorage) {
  const id = THEMES.some(([t]) => t === theme) ? theme : 'professional';
  document.documentElement.dataset.theme = id;
  try {
    storage.setItem(`${slug}:look`, id);
  } catch {
    /* the theme still applies for this visit */
  }
  paintBrowserBar();
  return id;
}
