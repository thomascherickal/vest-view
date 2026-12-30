import { h } from '../core/dom.js';
import { siteList, link } from './links.js';

export const aboutScreen = (ctx) => [
  h('h1', null, `About ${ctx.app.name}`),
  h('section', { class: 'card' },
    h('p', null, ctx.app.about),
    h('p', null, 'Made by Thomas Cherickal, The Digital Futurist, as a free companion to ',
      link('RECRUITED', 'https://thomascherickal.com/recruited'), '.'),
    h('p', null, ctx.app.ai
      ? 'No accounts, no analytics and no cookies. Your data stays on this device. The AI assistant is optional: it only runs with your own OpenRouter key, and only the questions you send leave this device.'
      : 'No accounts, no analytics, no cookies and no AI. Your data stays on this device.'),
    siteList()),
  h('section', { class: 'card' }, h('h2', null, 'Install it'),
    h('p', null, 'Chrome or Edge: choose Install app. iPhone and iPad: Share, then Add to Home Screen. Android: menu, then Install app.')),
];
