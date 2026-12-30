# Vest View

See what a job offer really pays, year by year: salary, bonus, RSUs, options, cliffs and vesting, in any currency. A free, offline, installable web app, and a companion to Chapter 8 of [RECRUITED](https://thomascherickal.com/recruited).

**Use it:** <https://thomascherickal.github.io/vest-view/>

![Vest View on a laptop, comparing two sample offers](./docs/screenshots/desktop.webp)

## What it does

- Type an offer once and see years 1 to 5 from your start date, in a chart and an exact table.
- Set face value beside a cautious value with an equity discount for each grant.
- Flag a year that falls more than 10%, and say why.
- Show what you keep and lose if you leave in any month.
- Compare up to four offers, using only exchange rates you type.
- Print, export a CSV, back up and restore your data.

Estimates before tax. Not financial, tax or legal advice.

## Run it

No build step and no runtime dependency. You need Node 20 or newer for the development tools.

```bash
npm install
npm start
```

Then open the address it prints.

## Test it

```bash
npm test
```

This checks file lengths, runs the unit and integration tests with a 100% coverage gate, then the browser tests (desktop, phone and tablet). The browser tests use your installed Google Chrome. `npm run mutate` plants deliberate faults in the rules and checks that a test catches each one.

After changing any shipped file, run `npm run precache` so the offline copy is refreshed (the tests fail if you forget).

## Privacy promise

No accounts, no analytics, no cookies and no tracking. Your data is stored only in your browser. The AI assistant is optional: it works only with your own OpenRouter key, talks only to openrouter.ai, and only once you open it. Otherwise the app asks the network for nothing but its own files, and a strict Content Security Policy enforces it.

## Licence

MIT. Copyright Thomas Cherickal, The Digital Futurist: [thomascherickal.com](https://thomascherickal.com/), [thedigitalfuturist.com](https://thedigitalfuturist.com/), [thomascherickal.github.io](https://thomascherickal.github.io).

The heading fonts in `styles/fonts/` are bundled with the app and keep their own open licences, listed in `styles/fonts/OFL.txt`.
