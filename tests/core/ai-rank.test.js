import { describe, it, expect } from 'vitest';
import { ranked, prices, writesText, benchmark, size, label, ROUTER, ROUTER_LABEL } from '../../src/ai/rank.js';

const free = (id, extra = {}) => ({ id, pricing: { prompt: '0', completion: '0' }, ...extra });
const paid = (id, i, o, extra = {}) => ({ id, pricing: { prompt: String(i / 1e6), completion: String(o / 1e6) }, ...extra });

describe('model ranking, like openrouter_ranking.py', () => {
  it('reads prices, refusing missing, empty, odd or negative ones', () => {
    expect(prices(paid('a', 1, 2))).toEqual([1, 2, 0]);
    expect(prices({ pricing: { prompt: '0', completion: '0', request: '0.5' } })).toEqual([0, 0, 0.5]);
    expect(prices({ pricing: { prompt: 0, completion: 0 } })).toEqual([0, 0, 0]);
    for (const pricing of [undefined, { prompt: '0' }, { prompt: '', completion: '0' }, { prompt: null, completion: '0' }, { prompt: 'x', completion: '0' }, { prompt: '-1', completion: '0' }]) {
      expect(prices({ pricing }), JSON.stringify(pricing)).toBeNull();
    }
  });
  it('keeps text-only models', () => {
    expect(writesText({})).toBe(true);
    expect(writesText({ architecture: { output_modalities: [] } })).toBe(true);
    expect(writesText({ architecture: { output_modalities: ['text', 'image'] } })).toBe(false);
  });
  it('scores by the intelligence index, else the mean of the others, but never openness', () => {
    expect(benchmark({ benchmarks: { artificial_analysis: { intelligence_index: 40, coding: 10 } } })).toBe(40);
    expect(benchmark({ benchmarks: { artificial_analysis: { coding: 10, maths: 20, openness_index: 99, note: 'x' } } })).toBe(15);
    expect(benchmark({ benchmarks: { artificial_analysis: { openness_index: 9 } } })).toBeNull();
    expect(benchmark(undefined)).toBeNull();
  });
  it('reads the size in the name', () => {
    expect(size('nemotron-3-ultra-550b-a55b')).toBe(550);
    expect(size('llama-3.1-8b-instruct')).toBe(8);
    expect(size('gpt-oss-1.5b')).toBe(1.5);
    expect(size('model-7bit')).toBe(0);
  });
  it('puts the router first, then free models most capable first, then paid cheapest first', () => {
    const scored = (n) => ({ benchmarks: { artificial_analysis: { intelligence_index: n } } });
    const data = [
      paid('dear', 10, 20), paid('cheap', 1, 2), paid('per-request', 1, 2, { pricing: { prompt: '0.000001', completion: '0.000002', request: '1' } }),
      free('unscored-70b:free'), free('unscored-8b:free'), free('twin:free', { name: 'Twin (free)' }), paid('twin', 5, 5, scored(50)),
      free('smart:free', scored(60)), free(ROUTER), free('image:free', { architecture: { output_modalities: ['image'] } }),
      free('old-8b:free', { created: 1 }), free('new-8b:free', { created: 2 }), free('wide-8b:free', { context_length: 9e5 }),
      free('a-8b:free', { name: 'A' }), free('b-8b:free', { name: 'B' }), free('b-8b-twin:free', { name: 'B' }), paid('b-8b-twin', 1, 1),
      paid('same-a', 7, 7, { name: 'Same' }), paid('same-b', 7, 7, { name: 'Same' }),
      { id: 'no-price' }, null, 'junk', { name: 'no id' },
    ];
    const { free: f, paid: p } = ranked(data);
    expect(f.map((m) => m.id)).toEqual([ROUTER, 'smart:free', 'twin:free', 'unscored-70b:free', 'b-8b-twin:free', 'wide-8b:free', 'new-8b:free', 'old-8b:free', 'a-8b:free', 'b-8b:free', 'unscored-8b:free']);
    expect(f[2]).toMatchObject({ name: 'Twin', score: 50, free: true });
    expect(p.map((m) => m.id)).toEqual(['b-8b-twin', 'cheap', 'per-request', 'twin', 'same-a', 'same-b', 'dear']);
    expect(p[0]).not.toHaveProperty('twinPrice');
    expect(ranked('nothing')).toEqual({ free: [], paid: [] });
  });
  it('labels free and paid models', () => {
    expect(label({ id: ROUTER })).toBe(ROUTER_LABEL);
    expect(label({ id: 'x', name: 'X', free: true })).toBe('X | Free');
    expect(label({ id: 'y', name: 'Y', free: false, priceIn: 0.5, priceOut: 1.25 })).toBe('Y | $0.50 in / $1.25 out per million tokens');
  });
});
