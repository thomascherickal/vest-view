import { HUNDRED, dec } from './money.js';

export const PERIODS = { monthly: 1, quarterly: 3, yearly: 12 };

/** "5, 15, 40, 40" to scaled percentages, or null if a part is not a number. */
export function parseSplit(text) {
  const parts = String(text).split(',').map((p) => dec(p));
  return parts.includes(null) ? null : parts;
}

export const splitSum = (split) => split.reduce((sum, p) => sum + p, 0n);

/** Whole units vested by month m. A custom split vests at the end of each year. */
export function vestedAt(grant, m) {
  const { units, months, cliff, freq, split } = grant;
  if (freq === 'custom') {
    const done = splitSum(split.slice(0, Math.floor(m / 12)));
    return Number((BigInt(units) * done) / HUNDRED);
  }
  if (m >= months) return units;
  if (m < cliff) return 0;
  const period = PERIODS[freq];
  const counted = Math.min(Math.floor(m / period) * period, months);
  return Number((BigInt(units) * BigInt(counted)) / BigInt(months));
}

/** Units vested in year n, as the difference of two running totals, so none is lost to rounding. */
export const yearUnits = (grant, n) => vestedAt(grant, 12 * n) - vestedAt(grant, 12 * (n - 1));

export const lastMonth = (grant) => (grant.freq === 'custom' ? grant.split.length * 12 : grant.months);

/** The first month after m at which more units vest, or null. */
export function nextVest(grant, m) {
  const now = vestedAt(grant, m);
  for (let next = m + 1; next <= lastMonth(grant); next += 1) {
    const units = vestedAt(grant, next) - now;
    if (units > 0) return { month: next, units };
  }
  return null;
}
