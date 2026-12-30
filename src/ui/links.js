import { h } from '../core/dom.js';

export const SITES = [
  ['thomascherickal.com', 'https://thomascherickal.com/'],
  ['thedigitalfuturist.com', 'https://thedigitalfuturist.com/'],
  ['thomascherickal.github.io', 'https://thomascherickal.github.io'],
];

export const link = (label, href) => h('a', { href, target: '_blank', rel: 'noopener' }, label);
export const siteList = () => h('ul', { class: 'links' }, SITES.map(([label, href]) => h('li', null, link(label, href))));
