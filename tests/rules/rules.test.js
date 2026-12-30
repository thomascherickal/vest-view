import { describe, it, expect } from 'vitest';
import { dec, format, plain, divRound } from '../../src/rules/money.js';
import { checkOffer } from '../../src/rules/check.js';
import { yearRows } from '../../src/rules/years.js';
import { vestedAt, nextVest } from '../../src/rules/vesting.js';
import { addMonths, parseDate, pretty } from '../../src/rules/dates.js';
import { offer, grant } from './offers.js';

const errors = (over) => checkOffer(offer(over)).errors;
const g = (over) => checkOffer(offer({ grants: [grant(over)] })).offer.grants[0];

describe('money', () => {
  it('reads plain and grouped numbers and refuses unclear ones', () => {
    expect([dec('1,000.5'), dec('10,00,000'), dec(' .5 '), dec('7.')]).toEqual([1000500000n, 1000000000000n, 500000n, 7000000n]);
    for (const bad of ['12,50', '-1', '1e3', 'abc', '.', '', '1.1234567', '9'.repeat(22)]) expect(dec(bad), bad).toBeNull();
  });
  it('rounds half up and formats each currency its own way', () => {
    expect([divRound(5n, 2n), divRound(4n, 3n)]).toEqual([3n, 1n]);
    expect(format(14200000, 'USD')).toBe('142,000.00');
    expect(format(1234567800, 'INR')).toBe('1,23,45,678.00');
    expect(format(1000, 'JPY')).toBe('1,000');
    expect(plain(14200000, 'USD')).toBe('142000.00');
  });
});

describe('checking an offer', () => {
  it('asks for what is missing', () => {
    expect(errors({ base: '', start: '' })).toEqual(['Enter the start date.', 'Enter the base salary.']);
    expect(errors({ grants: [grant({ units: '', price: '' })] })).toEqual(['Enter the units in grant 1.', 'Enter the price in grant 1.']);
    expect(errors({ grants: [grant({ type: 'options' })] })).toEqual(['Enter the strike price in grant 1.']);
    expect(errors({ grants: [grant({ months: '' })] })).toEqual(['Enter the vesting months in grant 1.', 'Vesting and cliff in grant 1 must be whole months.']);
  });
  it('refuses bad numbers', () => {
    expect(errors({ base: '12,50' })[0]).toMatch('use digits');
    expect(errors({ raise: '101' })).toEqual(['Check the yearly raise: it can be 100 at most.']);
    expect(errors({ grants: [grant({ discount: '101' })] })[0]).toMatch('discount');
    expect(errors({ grants: [grant({ units: '1.5' })] })[0]).toMatch('whole number');
    for (const over of [{ months: '0' }, { months: '1.5' }, { cliff: '0.5' }]) expect(errors({ grants: [grant(over)] })[0]).toMatch('whole months');
    expect(errors({ grants: [grant({ cliff: '60' })] })[0]).toMatch('longer than');
    for (const split of ['a,b', Array(11).fill('1').join()]) expect(errors({ grants: [grant({ freq: 'custom', split })] })[0]).toMatch('up to ten');
    expect(errors({ bonusKind: 'fixed', bonus: '5000' })).toEqual([]);
  });
});

describe('money lines', () => {
  it('pays a fixed bonus, benefits and a later sign-on', () => {
    const rows = yearRows(checkOffer(offer({ bonusKind: 'fixed', bonus: '5000', benefits: '1200.5', signOnYear: 2, grants: [] })).offer);
    expect(rows.map((r) => r.bonus)).toEqual(Array(5).fill(500000));
    expect(rows[0].benefits).toBe(120050);
    expect(rows.map((r) => r.signOn)).toEqual([0, 2000000, 0, 0, 0]);
  });
  it('moves equity with the share price and discounts each grant on its own', () => {
    const two = checkOffer(offer({ grants: [grant(), grant({ id: 'h', discount: '0' })] })).offer;
    expect(yearRows(two, 200)[0]).toMatchObject({ equity: 4800000, equityCautious: 3600000 });
    expect(yearRows(two, 0)[0].equity).toBe(0);
  });
  it('rounds once per grant, keeping tiny prices', () => {
    const one = checkOffer(offer({ grants: [grant({ units: '10000', price: '0.0375', discount: '50' })] })).offer;
    expect(yearRows(one)[0]).toMatchObject({ equity: 9375, equityCautious: 4688 });
  });
});

describe('vesting edges', () => {
  it('vests everything in the final month even when it is not a full period', () => {
    const odd = g({ units: '100', months: '50', freq: 'quarterly' });
    expect([vestedAt(odd, 49), vestedAt(odd, 50), vestedAt(odd, 99)]).toEqual([96, 100, 100]);
    expect(vestedAt(g({ cliff: '0', freq: 'yearly' }), 11)).toBe(0);
  });
  it('finds the next vesting date', () => {
    expect(nextVest(g(), 11)).toEqual({ month: 12, units: 1200 });
    expect(nextVest(g(), 48)).toBeNull();
    expect(nextVest(g({ freq: 'custom', split: '50,50' }), 12)).toEqual({ month: 24, units: 2400 });
  });
  it('counts calendar months and holds month ends', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-11-15', 14)).toBe('2029-01-15');
    expect(pretty('2027-03-01')).toBe('1 Mar 2027');
    for (const bad of ['2027-02-30', '2027-13-01', '2027-00-01', '2027-01-00', 'soon']) expect(parseDate(bad)).toBeNull();
  });
});
