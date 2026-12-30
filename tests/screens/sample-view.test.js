import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, $, $$, settle } from './helpers.js';

afterEach(() => vi.useRealTimers());

const find = (text) => $$('.sample-card').find((c) => c.querySelector('h4').textContent === text);
const texts = (el) => [...el.querySelectorAll('p')].map((p) => p.textContent);

describe('the Sample Data tab', () => {
  it('shows every sample offer by currency with its totals and equity, then adds them all', async () => {
    const ctx = await start('sample-data');
    expect($$('main h2').map((h) => h.textContent)).toEqual(['Offers (20)']);
    expect($$('.sample-group h3').map((h) => h.textContent)).toEqual(['AUD (1)', 'CAD (2)', 'EUR (2)', 'GBP (2)', 'INR (4)', 'JPY (1)', 'SGD (2)', 'USD (6)']);
    expect($$('.sample-card')).toHaveLength(20);
    expect(texts(find('Offer A'))).toEqual(['Starts 1 Mar 2027', 'Base USD 100,000, bonus 10%, sign-on USD 20,000', 'Year 1: USD 142,000.00; 4 years: USD 528,198.97', '4,800 RSUs at 10.00', 'Clawback: Repay the sign-on bonus if you leave within 12 months.', 'RSUs']);
    expect(texts(find('Offer B'))).toEqual(expect.arrayContaining(['Base USD 112,000, bonus 8%', 'Recruiter says: Stock options']));
    expect(texts(find('Harbor Analytics, Data Engineer (Berlin)'))[1]).toBe('Base EUR 78,000, bonus EUR 5,000');
    expect(texts(find('Tidewater Bank, DevOps Lead (London)'))).toEqual(expect.arrayContaining(['No equity', 'Cash only']));
    $('#sample-add-all').click();
    await settle();
    expect(ctx.store.data.offers).toHaveLength(20);
  });
});
