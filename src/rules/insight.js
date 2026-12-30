import { divRound } from './money.js';
import { PARTS, unitsValue } from './years.js';
import { vestedAt, nextVest } from './vesting.js';

const WHY = {
  signOn: 'the sign-on bonus was paid only once',
  equity: 'less equity vests that year',
  bonus: 'the bonus is smaller',
  base: 'the base salary is lower',
  benefits: 'the benefits are smaller',
};

/** Years whose face total falls more than 10% below the year before, with the biggest cause. */
export function drops(rows) {
  return rows.slice(1).flatMap((row, i) => {
    const before = rows[i];
    const fall = before.face - row.face;
    if (fall * 10 <= before.face) return [];
    const [cause] = PARTS.map(([key]) => key).sort((a, b) => before[b] - row[b] - (before[a] - row[a]));
    const percent = (Number(divRound(BigInt(fall) * 1000n, BigInt(before.face))) / 10).toFixed(1);
    return [{ year: row.year, percent, text: `Year ${row.year} drops ${percent}%, mainly because ${WHY[cause]}.` }];
  });
}

/** What you would keep and lose if you left after `month` full months. */
export function leaveAt(offer, month, price = 100) {
  return offer.grants.map((grant) => {
    const vested = vestedAt(grant, month);
    const lost = grant.units - vested;
    return {
      grant, vested, lost,
      kept: unitsValue(grant, vested, offer.currency, price),
      gone: unitsValue(grant, lost, offer.currency, price),
      beforeCliff: grant.freq === 'custom' ? month < 12 : month < grant.cliff,
      next: nextVest(grant, month),
    };
  });
}

/** Units that only vest after year 5, so the table does not show them. */
export const laterUnits = (offer) => offer.grants.reduce((sum, g) => sum + g.units - vestedAt(g, 60), 0);
