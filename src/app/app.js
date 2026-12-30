import { sample } from './sample.js';
import { offersScreen } from './offers.js';
import { yearsScreen } from './years.js';
import { compareScreen } from './compare.js';
import { editScreen } from './editor.js';
import { checkOffer } from '../rules/check.js';
import { yearRows } from '../rules/years.js';
import { format } from '../rules/money.js';
import { pretty } from '../rules/dates.js';

const text = 'str';
const grant = {
  id: text, type: { oneOf: ['rsu', 'options'] }, units: text, price: text, strike: text, months: text, cliff: text,
  freq: { oneOf: ['monthly', 'quarterly', 'yearly', 'custom'] }, split: text, discount: text,
};
const currency = { oneOf: Intl.supportedValuesOf('currency') };
const offer = {
  id: text, name: text, currency, start: text, base: text, raise: text, benefits: text,
  bonusKind: { oneOf: ['percent', 'fixed'] }, bonus: text, guaranteed: 'bool', signOn: text, signOnYear: { oneOf: [1, 2, 3, 4, 5] }, clawback: text,
  grants: { list: grant },
  answers: { kind: text, share: text, vesting: text, leave: text, sell: text, targets: text },
  createdAt: 'num', updatedAt: 'num', sample: { opt: 'bool' },
};
const rate = { id: text, from: currency, to: currency, rate: text, on: 'num', updatedAt: 'num', sample: { opt: 'bool' } };

const equity = (g) => `${Number(g.units).toLocaleString('en-US')} ${g.type === 'rsu' ? 'RSUs' : 'options'} at ${g.price}`;
/** The Sample Data tab: every sample offer, grouped by its currency (exchange rates start empty). */
const sampleView = {
  sections: [
    { collection: 'offers', title: 'Offers', groupBy: (r) => r.currency,
      item: (r) => {
        const rows = yearRows(checkOffer(r).offer); // every sample offer passes the checks
        const total = (n) => `${r.currency} ${format(rows.slice(0, n).reduce((sum, y) => sum + y.face, 0), r.currency)}`;
        const money = (v) => `${r.currency} ${Number(v).toLocaleString(r.currency === 'INR' ? 'en-IN' : 'en-US')}`;
        const pay = [`Base ${money(r.base)}`, `bonus ${r.bonusKind === 'percent' ? `${r.bonus}%` : money(r.bonus)}`, r.signOn && `sign-on ${money(r.signOn)}`];
        return { title: r.name, lines: [`Starts ${pretty(r.start)}`, pay.filter(Boolean).join(', '), `Year 1: ${total(1)}; 4 years: ${total(4)}`,
          r.grants.map(equity).join('; ') || 'No equity', r.clawback && `Clawback: ${r.clawback}`, r.answers.kind && `Recruiter says: ${r.answers.kind}`],
          tags: r.grants.length ? r.grants.map((g) => (g.type === 'rsu' ? 'RSUs' : 'Options')) : ['Cash only'] };
      } },
  ],
};

export const app = {
  slug: 'vest-view',
  name: 'Vest View',
  about: 'See what a job offer really pays, year by year: salary, bonus, RSUs, options, cliffs and vesting. It goes with Chapter 8 of RECRUITED. Estimates before tax. Not financial, tax or legal advice.',
  defaults: {},
  settingsSpec: {},
  collections: { offers: offer, rates: rate },
  labels: { offers: 'offers', rates: 'exchange rates' },
  sample,
  sampleView,
  explain: {
    what: "Vest View shows what a job offer really pays, year by year. It adds up salary, bonus, RSUs, options, signing bonuses, cliffs and vesting, so you can see which year is strong, which drops, and how much is only a promise. Figures are estimates before tax, not financial, tax or legal advice.",
    steps: [
      "Open Offers and press New offer. Type what the offer letter says: salary, bonus, equity and vesting.",
      "Check the chart on the offer card: guaranteed pay and promised pay are shown apart.",
      "Open Years to see each year's total and where it drops, for example after a signing bonus ends.",
      "Add a second offer and open Compare to see which pays more in year one and over four years.",
      "Use the questions in the app to ask the recruiter about anything that looks unclear.",
    ],
    preview: "",
  },
  ai: {
    queries: [
      "Explain the difference between RSUs and stock options in plain words.",
      "What does a one-year cliff mean for me if I leave after eleven months?",
      "Compare my offers: which one pays more over four years, and why?",
      "Which numbers in my offers are guaranteed and which are only promises?",
      "What questions should I ask a recruiter about the equity in this offer?",
      "How does a back-loaded vesting schedule change what I earn each year?",
      "What happens to my unvested shares if the company is acquired?",
      "Explain a signing bonus clawback and how to spot one.",
      "How should I think about a startup's options versus a public company's RSUs?",
      "What should I check before I trust the share price an offer uses?",
    ],
  },
  routes: [
    { path: '', label: 'Offers', render: offersScreen },
    { path: 'years', label: 'Years', render: yearsScreen },
    { path: 'compare', label: 'Compare', render: compareScreen },
    { path: 'edit', render: editScreen },
  ],
};
