/** Years 1 to 5 from the start date. Every line item is rounded half up exactly once. */
import { SCALE, HUNDRED, divRound, unit } from './money.js';
import { yearUnits } from './vesting.js';

export const YEARS = [1, 2, 3, 4, 5];
export const PARTS = [['base', 'Base'], ['bonus', 'Bonus'], ['signOn', 'Sign-on'], ['equity', 'Equity'], ['benefits', 'Benefits']];

/** Value of some units with the share price at `price` percent of today's. Never below zero. */
export function unitsValue(grant, units, currency, price = 100) {
  const each = grant.price * BigInt(price) - grant.strike * 100n;
  const value = BigInt(units) * (each > 0n ? each : 0n) * unit(currency);
  return {
    face: Number(divRound(value, SCALE * 100n)),
    cautious: Number(divRound(value * (HUNDRED - grant.discount), SCALE * 100n * HUNDRED)),
  };
}

function cash(offer, n) {
  const money = unit(offer.currency);
  const grown = offer.base * (HUNDRED + offer.raise) ** BigInt(n - 1);
  const scale = SCALE * HUNDRED ** BigInt(n - 1);
  return {
    base: Number(divRound(grown * money, scale)),
    bonus: Number(offer.bonusKind === 'percent'
      ? divRound(grown * offer.bonus * money, scale * HUNDRED)
      : divRound(offer.bonus * money, SCALE)),
    signOn: offer.signOnYear === n ? Number(divRound(offer.signOn * money, SCALE)) : 0,
    benefits: Number(divRound(offer.benefits * money, SCALE)),
  };
}

export function yearRows(offer, price = 100) {
  return YEARS.map((n) => {
    const values = offer.grants.map((g) => unitsValue(g, yearUnits(g, n), offer.currency, price));
    const equity = values.reduce((sum, v) => sum + v.face, 0);
    const equityCautious = values.reduce((sum, v) => sum + v.cautious, 0);
    const row = { year: n, ...cash(offer, n), equity, equityCautious };
    row.face = row.base + row.bonus + row.signOn + row.equity + row.benefits;
    row.cautious = row.face - equity + equityCautious;
    return row;
  });
}
