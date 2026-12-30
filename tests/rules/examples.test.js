import { describe, it, expect } from 'vitest';
import { checkOffer } from '../../src/rules/check.js';
import { yearRows } from '../../src/rules/years.js';
import { drops } from '../../src/rules/insight.js';
import { vestedAt, yearUnits, parseSplit } from '../../src/rules/vesting.js';
import { offer, grant } from './offers.js';

const parsed = (over) => checkOffer(offer(over)).offer;
const first = (over) => parsed(over).grants[0];
const column = (rows, key) => rows.slice(0, 4).map((r) => r[key]);

describe('worked example: Offer A', () => {
  const rows = yearRows(parsed());
  it('matches every cell of the table', () => {
    expect(column(rows, 'base')).toEqual([10000000, 10300000, 10609000, 10927270]);
    expect(column(rows, 'bonus')).toEqual([1000000, 1030000, 1060900, 1092727]);
    expect(column(rows, 'signOn')).toEqual([2000000, 0, 0, 0]);
    expect(column(rows, 'equity')).toEqual([1200000, 1200000, 1200000, 1200000]);
    expect(column(rows, 'face')).toEqual([14200000, 12530000, 12869900, 13219997]);
  });
  it('gives 136,000.00 in year 1 at the 50% discount', () => expect(rows[0].cautious).toBe(13600000));
  it('flags year 2 as down 11.8%', () => {
    expect(drops(rows)).toEqual([{ year: 2, percent: '11.8', text: 'Year 2 drops 11.8%, mainly because the sign-on bonus was paid only once.' }]);
  });
  it('vests 0, 1200, 1200 and 1500 units at months 11, 12, 14 and 15', () => {
    expect([11, 12, 14, 15].map((m) => vestedAt(first(), m))).toEqual([0, 1200, 1200, 1500]);
  });
});

describe('worked examples: vesting', () => {
  it('splits 1,000 units 5, 15, 40, 40 as 50, 150, 400, 400', () => {
    const g = first({ grants: [grant({ units: '1000', freq: 'custom', split: '5, 15, 40, 40' })] });
    expect([1, 2, 3, 4].map((n) => yearUnits(g, n))).toEqual([50, 150, 400, 400]);
  });
  it('values options in year 1 at 1,750.00, and at 0 below the strike', () => {
    const options = (price) => parsed({ grants: [grant({ type: 'options', units: '1000', strike: '5.00', price, freq: 'monthly' })] });
    expect(yearUnits(options('12.00').grants[0], 1)).toBe(250);
    expect(yearRows(options('12.00'))[0].equity).toBe(175000);
    expect(yearRows(options('4.00'))[0].equity).toBe(0);
  });
  it('keeps all 1,001 units over 48 months monthly', () => {
    const g = first({ grants: [grant({ units: '1001', freq: 'monthly' })] });
    expect(vestedAt(g, 48)).toBe(1001);
    expect([1, 2, 3, 4].reduce((sum, n) => sum + yearUnits(g, n), 0)).toBe(1001);
  });
  it('refuses a split of 25, 25, 25, 24 and says it adds up to 99', () => {
    const { errors } = checkOffer(offer({ grants: [grant({ freq: 'custom', split: '25, 25, 25, 24' })] }));
    expect(errors).toEqual(['Refused: the split in grant 1 adds up to 99, not 100.']);
    expect(parseSplit('25, 25, 25, 25')).toHaveLength(4);
  });
});
