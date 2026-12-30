import { describe, it, expect } from 'vitest';
import { app } from '../../src/app/app.js';
import { clean } from '../../src/core/validate.js';
import { checkOffer } from '../../src/rules/check.js';

const { offers, rates } = app.sample(new Date(2027, 0, 15, 10).getTime());

describe('sample data', () => {
  it('has twenty offers, ten times the first two, and no typed rates', () => {
    expect(offers).toHaveLength(20);
    expect(rates).toEqual([]);
  });
  it('spreads the offers over currencies and kinds of pay', () => {
    expect(new Set(offers.map((o) => o.currency)).size).toBeGreaterThanOrEqual(6);
    const grants = offers.flatMap((o) => o.grants);
    expect(new Set(grants.map((g) => g.type))).toEqual(new Set(['rsu', 'options']));
    expect(new Set(grants.map((g) => g.freq))).toEqual(new Set(['monthly', 'quarterly', 'yearly', 'custom']));
    expect(offers.some((o) => !o.grants.length)).toBe(true);
  });
  it('uses unique sample ids and marks every offer as sample', () => {
    expect(new Set(offers.map((o) => o.id)).size).toBe(20);
    const grantIds = offers.flatMap((o) => o.grants.map((g) => g.id));
    expect(new Set(grantIds).size).toBe(grantIds.length);
    expect([...offers.map((o) => o.id), ...grantIds].every((id) => id.startsWith('sample-'))).toBe(true);
    expect(offers.every((o) => o.sample === true)).toBe(true);
  });
  it('is valid and complete, so every offer can be shown and compared', () => {
    for (const offer of offers) {
      expect(() => clean(offer, app.collections.offers)).not.toThrow();
      expect(checkOffer(offer).errors).toEqual([]);
    }
  });
});
