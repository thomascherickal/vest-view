import { describe, it, expect } from 'vitest';
import { checkOffer } from '../../src/rules/check.js';
import { compare, convert, verdict } from '../../src/rules/compare.js';
import { drops, leaveAt, laterUnits } from '../../src/rules/insight.js';
import { unanswered } from '../../src/rules/questions.js';
import { yearCsv } from '../../src/rules/csv.js';
import { yearRows } from '../../src/rules/years.js';
import { offer, grant, answers } from './offers.js';

const parsed = (over) => checkOffer(offer(over)).offer;
const made = (name, face, total, cautious = [face, total]) => ({ name, face: { years: [face], total }, cautious: { years: [cautious[0]], total: cautious[1] } });

describe('comparing offers', () => {
  const b = () => parsed({ id: 'b', name: 'Offer B', currency: 'INR', grants: [], signOn: '' });
  it('will not mix currencies without a typed rate', () => {
    expect(compare([parsed(), b()], 'USD', [])).toEqual({ missing: ['INR'], list: [] });
    expect(compare([parsed(), b()], 'USD', [{ id: 'INR>USD', rate: '0' }]).missing).toEqual(['INR']);
  });
  it('converts each year, totals four years and averages them', () => {
    const { list } = compare([parsed(), b()], 'USD', [{ id: 'INR>USD', rate: '0.012' }]);
    expect(list[0].face.total).toBe(52819897);
    expect(list[0].face.average).toBe(13204974);
    expect(list[1].face.years[0]).toBe(132000);
    expect(convert(1000, 'JPY', 'USD', 7000n)).toBe(700);
    expect(convert(100, 'USD', 'JPY', 150000000n)).toBe(150);
  });
  it('writes the result as a sentence', () => {
    expect(verdict([made('Offer A', 2, 5), made('Offer B', 1, 9)])).toBe('Offer A pays more in year 1. Offer B pays more over four years.');
    expect(verdict([made('A', 2, 9), made('B', 1, 5)])).toBe('A pays more in year 1 and over four years.');
    expect(verdict([made('A', 2, 9), made('B', 2, 9), made('C', 2, 1)])).toBe('A, B and C pay the same in year 1. A and B pay the same over four years.');
    expect(verdict([made('A', 2, 9, [1, 1]), made('B', 1, 5)])).toContain('On cautious values: A and B pay the same in year 1. B pays more over four years.');
    expect(verdict([made('A', 1, 1)])).toBe('');
  });
});

describe('drops, leaving and what is left', () => {
  const row = (face, over = {}) => ({ base: face, bonus: 0, signOn: 0, equity: 0, benefits: 0, face, ...over });
  it('flags only falls of more than 10%', () => {
    expect(drops([row(1000), row(900)])).toEqual([]);
    expect(drops([row(1000), row(899)])[0]).toMatchObject({ percent: '10.1' });
    expect(drops([row(0), row(0)])).toEqual([]);
  });
  it('shows nothing vested one month before the cliff', () => {
    const [before] = leaveAt(parsed(), 11);
    expect(before).toMatchObject({ vested: 0, lost: 4800, beforeCliff: true, next: { month: 12, units: 1200 } });
    expect(before.gone).toEqual({ face: 4800000, cautious: 2400000 });
    expect(leaveAt(parsed(), 12)[0]).toMatchObject({ vested: 1200, beforeCliff: false });
    const custom = parsed({ grants: [grant({ freq: 'custom', split: '50,50' })] });
    expect(leaveAt(custom, 11)[0].beforeCliff).toBe(true);
    expect(leaveAt(custom, 12)[0].beforeCliff).toBe(false);
  });
  it('counts units that vest after year 5', () => {
    expect(laterUnits(parsed())).toBe(0);
    expect(laterUnits(parsed({ grants: [grant({ months: '72', freq: 'monthly' })] }))).toBe(800);
  });
});

describe('taking it with you', () => {
  it('lists unanswered questions, treating an entered grant as the kind of equity', () => {
    expect(unanswered(offer()).map(([k]) => k)).toEqual(['share', 'vesting', 'leave', 'sell', 'targets']);
    expect(unanswered(offer({ grants: [], answers: { ...answers(), sell: 'At IPO' } })).map(([k]) => k)).toEqual(['kind', 'share', 'vesting', 'leave', 'targets']);
  });
  it('writes a safe CSV of the year table', () => {
    const text = yearCsv(offer({ name: '=1+1, "x"' }), yearRows(parsed()));
    expect(text).toContain('Offer,"\'=1+1, ""x"""\r\n');
    expect(text).toContain('1,100000.00,10000.00,20000.00,12000.00,6000.00,0.00,142000.00,136000.00');
  });
});
