import { h } from '../core/dom.js';

/** Two plain sentences for every term. */
export const TERMS = {
  base: ['Base salary', 'The fixed pay you get for doing the job. Most other numbers are worked out from it.'],
  raise: ['Yearly raise', 'How much you expect your base to grow each year. Leave it at 0 unless the offer promises a raise.'],
  benefits: ['Benefits', 'What perks such as insurance or retirement matching are worth in a year. Use your own honest estimate.'],
  bonus: ['Bonus', 'Extra pay on top of base, as a share of it or as a set amount. Ask how often people actually receive it in full.'],
  guaranteed: ['Guaranteed or target', 'A guaranteed bonus is written as yours. A target bonus is what you may get if goals are met, so it is not promised.'],
  signOn: ['Sign-on bonus', 'A one-time payment for joining. It does not repeat in later years.'],
  clawback: ['Clawback', 'A rule that makes you pay money back, often if you leave early. Write down what your letter says.'],
  rsu: ['RSUs', 'Restricted stock units are a promise of company shares that become yours over time. Each vested unit is worth one share.'],
  options: ['Stock options', 'The right to buy shares later at a fixed price. They are worth something only if the share price is above that price.'],
  units: ['Units', 'The number of RSUs or options in the grant. Ask what share of the whole company that is.'],
  price: ['Price per unit', 'What one share is worth today. For a private company this is an estimate, not money you can spend.'],
  strike: ['Strike price', 'The fixed price you must pay to buy each share with an option. You gain only the difference above it.'],
  months: ['Vesting months', 'How long it takes for the whole grant to become yours. Four years, or 48 months, is common.'],
  cliff: ['Cliff', 'The wait before anything vests at all. If you leave before it, you keep none of the grant.'],
  freq: ['Vesting frequency', 'How often another slice becomes yours after the cliff. A custom split gives each year its own percentage.'],
  split: ['Custom split', 'The percentage that vests at the end of each year, such as 5, 15, 40, 40. The numbers must add up to exactly 100.'],
  discount: ['Equity discount', 'How much you mark down shares because they are only a promise. The book uses 50%, and public shares can sensibly use less.'],
  face: ['Face value', 'Everything added up as the offer letter states it. It assumes shares keep their price and every bonus is paid.'],
  cautious: ['Cautious value', 'The same total with equity marked down by your discount. It is a steadier number to plan your life on.'],
  rate: ['Exchange rate', 'What one unit of one currency buys in another. You type it, and this app never fetches one.'],
};

let ids = 0;
/** An "i" button that shows or hides the explanation of one term. */
export function info(key) {
  const [name, text] = TERMS[key];
  const tip = h('p', { class: 'tip', id: `tip${++ids}`, hidden: true }, h('strong', null, `${name}: `), text);
  const open = h('button', {
    type: 'button', class: 'info', 'aria-label': `What is ${name}?`, 'aria-expanded': 'false', 'aria-controls': tip.id,
    onclick: () => {
      tip.hidden = !tip.hidden;
      open.setAttribute('aria-expanded', String(!tip.hidden));
    },
  }, 'i');
  return [open, tip];
}
