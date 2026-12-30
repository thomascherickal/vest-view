# Vest View

See what a job offer really pays, year by year: salary, bonus, RSUs, options, cliffs and vesting, in any currency. A free, offline, installable web app, and a companion to Chapter 8 of [RECRUITED](https://thomascherickal.com/recruited).

**Use it:** <https://thomascherickal.github.io/vest-view/>

![Vest View on a laptop, comparing two sample offers](./docs/screenshots/desktop.webp)

## What it does

- Type an offer once and see years 1 to 5 from your start date, in a stacked chart and an exact table.
- Set face value beside a cautious value that discounts each equity grant.
- Get a warning, with the reason, when a year falls more than 10%.
- Pick any month to see what you keep and lose if you leave.
- Compare up to four offers, using only the exchange rates you type.
- Print, export a CSV, and back up or restore your data as JSON.

Estimates before tax. Not financial, tax or legal advice.

## How to use it

Open the Sample Data tab to look around: it groups the sample offers by currency, and you can add all of them, one group, or remove them again. Or add your own offer and type what the letter says, then open Years, and add a second offer to open Compare.

## Themes

Dark, Light, Playful, Professional, Artistic and Techno. Professional is the default, and your choice is remembered in your browser.

## Privacy and offline

Your data lives only in your browser (IndexedDB). No accounts, no sign-in, no analytics, no cookies. After one visit the app works offline through a service worker. Use Your data to export or import a JSON backup.

The AI assistant is optional. It works only with your own OpenRouter API key, never a subscription, and talks only to openrouter.ai once you use it. The key stays in this browser and is never exported. A strict Content Security Policy enforces this.

## Install it

- Chrome or Edge: choose Install app.
- Android: browser menu, then Install app.
- iPhone or iPad: Share, then Add to Home Screen.

## Tech stack

Plain JavaScript modules, no build step and no runtime dependency, with IndexedDB storage and a service worker. Vitest, jsdom and Playwright are development tools only.

## Run it

Needs Node 20 or newer.

```bash
npm install
npm start
```

Then open the address it prints.

## Test it

```bash
npm test
```

This checks file lengths, runs the unit tests with a 100% coverage gate, then the Playwright browser tests (desktop, phone and tablet) in your installed Google Chrome. `npm run mutate` plants deliberate faults in the rules and checks that a test catches each one. After changing any shipped file, run `npm run precache` to refresh the offline copy.

## Licence

MIT. Copyright Thomas Cherickal, The Digital Futurist: [thomascherickal.com](https://thomascherickal.com/), [thedigitalfuturist.com](https://thedigitalfuturist.com/), [thomascherickal.github.io](https://thomascherickal.github.io).

The heading fonts in `styles/fonts/` are bundled with the app and keep their own open licences, listed in `styles/fonts/OFL.txt`.
