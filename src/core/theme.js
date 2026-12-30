export const THEMES = [
  ['dark', 'Dark'],
  ['light', 'Light'],
  ['playful', 'Playful'],
  ['professional', 'Professional'],
  ['artistic', 'Artistic'],
  ['techno', 'Techno'],
];

export function setTheme(slug, theme, storage = globalThis.localStorage) {
  const id = THEMES.some(([t]) => t === theme) ? theme : 'dark';
  document.documentElement.dataset.theme = id;
  try {
    storage.setItem(`${slug}:theme`, id);
  } catch {
    /* the theme still applies for this visit */
  }
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
  return id;
}
