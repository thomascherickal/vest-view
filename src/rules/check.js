/** Turns a saved offer (text as typed) into exact numbers, or says in plain words what to fix. */
import { dec, HUNDRED, SCALE } from './money.js';
import { parseSplit, splitSum } from './vesting.js';
import { parseDate } from './dates.js';

const shown = (scaled) => String(Number(scaled) / Number(SCALE));
const whole = (value) => value !== null && value % SCALE === 0n;

function reader(errors) {
  return (text, label, { required = false, max = null } = {}) => {
    if (String(text).trim() === '') {
      if (required) errors.push(`Enter ${label}.`);
      return 0n;
    }
    const value = dec(text);
    if (value === null) errors.push(`Check ${label}: use digits, with a dot for decimals.`);
    else if (max !== null && value > max) errors.push(`Check ${label}: it can be ${shown(max)} at most.`);
    else return value;
    return 0n;
  };
}

function checkGrant(grant, index, errors) {
  const label = `grant ${index + 1}`;
  const read = reader(errors);
  const units = read(grant.units, `the units in ${label}`, { required: true, max: 10n ** 12n * SCALE });
  if (!whole(units)) errors.push(`Units in ${label} must be a whole number.`);
  const out = {
    ...grant,
    units: Number(units / SCALE),
    price: read(grant.price, `the price in ${label}`, { required: true }),
    strike: grant.type === 'options' ? read(grant.strike, `the strike price in ${label}`, { required: true }) : 0n,
    discount: read(grant.discount, `the discount in ${label}`, { required: true, max: HUNDRED }),
    months: 48, cliff: 12, split: [],
  };
  if (grant.freq === 'custom') {
    const split = parseSplit(grant.split);
    if (!split || split.length > 10) errors.push(`Check the split in ${label}: up to ten percentages separated by commas.`);
    else if (splitSum(split) !== HUNDRED) errors.push(`Refused: the split in ${label} adds up to ${shown(splitSum(split))}, not 100.`);
    else out.split = split;
    return out;
  }
  const months = read(grant.months, `the vesting months in ${label}`, { required: true, max: 600n * SCALE });
  const cliff = read(grant.cliff, `the cliff in ${label}`, { max: 600n * SCALE });
  if (!whole(months) || months === 0n || !whole(cliff)) errors.push(`Vesting and cliff in ${label} must be whole months.`);
  else if (cliff > months) errors.push(`The cliff in ${label} is longer than the vesting itself.`);
  out.months = Number(months / SCALE);
  out.cliff = Number(cliff / SCALE);
  return out;
}

/** Returns {errors, offer}. Only use the offer when there are no errors. */
export function checkOffer(record) {
  const errors = [];
  const read = reader(errors);
  const date = parseDate(record.start);
  if (!date) errors.push('Enter the start date.');
  else if (date.y < 2000 || date.y > 2100) errors.push('Check the start date: the year should be between 2000 and 2100.');
  const offer = {
    ...record,
    base: read(record.base, 'the base salary', { required: true }),
    raise: read(record.raise, 'the yearly raise', { max: HUNDRED }),
    benefits: read(record.benefits, 'the benefits'),
    bonus: read(record.bonus, 'the bonus', record.bonusKind === 'percent' ? { max: 10n * HUNDRED } : {}),
    signOn: read(record.signOn, 'the sign-on bonus'),
    grants: record.grants.map((g, i) => checkGrant(g, i, errors)),
  };
  return { errors, offer };
}
