import { describe, it, expect } from 'vitest';
import { checkOffer } from '../../src/rules/check.js';
import { compare } from '../../src/rules/compare.js';
import { offer, grant } from './offers.js';

describe('regressions', () => {
  it('refuses a half-typed or far-off start year instead of crashing later', () => {
    for (const start of ['0027-03-01', '1999-12-31', '9999-01-01']) {
      expect(checkOffer(offer({ start })).errors, start).toEqual(['Check the start date: the year should be between 2000 and 2100.']);
    }
  });
  it('asks for a discount instead of reading a blank one as zero', () => {
    expect(checkOffer(offer({ grants: [grant({ discount: '' })] })).errors).toEqual(['Enter the discount in grant 1.']);
    expect(checkOffer(offer({ grants: [grant({ discount: '0' })] })).errors).toEqual([]);
  });
  it('tells unnamed offers apart', () => {
    const blank = checkOffer(offer({ name: ' ' })).offer;
    expect(compare([blank, blank], 'USD', []).list.map((o) => o.name)).toEqual(['Untitled offer 1', 'Untitled offer 2']);
  });
});
