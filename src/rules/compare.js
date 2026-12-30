/** Offers side by side, in one currency, using only rates the person typed. */
import { SCALE, dec, divRound, unit } from './money.js';
import { yearRows } from './years.js';

export const rateId = (from, to) => `${from}>${to}`;

export const convert = (minor, from, to, rate) =>
  Number(divRound(BigInt(minor) * rate * unit(to), SCALE * unit(from)));

/** Returns {missing: [currencies without a rate], list}. The list is empty while any rate is missing. */
export function compare(offers, target, rates, price = 100) {
  const rate = new Map(rates.map((r) => [r.id, dec(r.rate)]));
  const missing = [...new Set(offers.map((o) => o.currency))]
    .filter((c) => c !== target && !rate.get(rateId(c, target)));
  if (missing.length) return { missing, list: [] };
  const list = offers.map((offer, index) => {
    const move = (v) => (offer.currency === target ? v : convert(v, offer.currency, target, rate.get(rateId(offer.currency, target))));
    const rows = yearRows(offer, price);
    const side = (key) => {
      const years = rows.map((r) => move(r[key]));
      const total = years.slice(0, 4).reduce((sum, v) => sum + v, 0);
      return { years, total, average: Number(divRound(BigInt(total), 4n)) };
    };
    return { id: offer.id, name: offer.name.trim() || `Untitled offer ${index + 1}`, face: side('face'), cautious: side('cautious') };
  });
  return { missing, list };
}

const names = (list) => (list.length < 2 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

function winners(list, pick) {
  const best = Math.max(...list.map(pick));
  return list.filter((o) => pick(o) === best).map((o) => o.name);
}

const says = (who, when) => `${names(who)} ${who.length > 1 ? 'pay the same' : 'pays more'} ${when}.`;

function sentence(list, key) {
  const first = winners(list, (o) => o[key].years[0]);
  const long = winners(list, (o) => o[key].total);
  if (first.length === 1 && long.length === 1 && first[0] === long[0]) return `${first[0]} pays more in year 1 and over four years.`;
  return `${says(first, 'in year 1')} ${says(long, 'over four years')}`;
}

/** The result in words. A second sentence appears only when the cautious answer differs. */
export function verdict(list) {
  if (list.length < 2) return '';
  const face = sentence(list, 'face');
  const cautious = sentence(list, 'cautious');
  return face === cautious ? face : `${face} On cautious values: ${cautious}`;
}
