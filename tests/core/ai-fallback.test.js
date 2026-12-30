import { describe, it, expect, vi } from 'vitest';
import { ask, chain, describe as say, looksFree, clock, aiError } from '../../src/ai/fallback.js';
import { limits, ALL_FREE } from '../../src/ai/limits.js';
import { local } from '../../src/ai/local.js';
import { ranked } from '../../src/ai/rank.js';
import { MODELS } from './ai-helpers.js';

const NOW = Date.UTC(2027, 0, 15, 10);
const list = ranked(MODELS);
const setup = (answers) => {
  localStorage.clear();
  const store = local('toy');
  const events = [];
  const tryModel = vi.fn(async (id) => {
    const a = answers[id] ?? answers['*'];
    if (typeof a === 'number') throw Object.assign(aiError(a, `HTTP ${a}`), { reset: a === 429 ? NOW + 30000 : undefined });
    return a;
  });
  const options = { limits: limits(store), catalog: async () => list, notify: (e) => events.push(e), now: () => NOW };
  return { store, events, tryModel, options };
};

describe('rate-limit fallback, like llm_fallback.py', () => {
  it('orders the next free models after the chosen one, the router last, then paid', () => {
    expect(chain('big/model-70b:free', list.free, list.paid).map((m) => m.id)).toEqual(['small/model-8b:free', 'openrouter/free', 'cheap/paid', 'dear/paid']);
    expect(chain('small/model-8b:free', list.free, list.paid).map((m) => m.id)).toEqual(['big/model-70b:free', 'openrouter/free', 'cheap/paid', 'dear/paid']);
    expect(chain('cheap/paid', list.free, list.paid).map((m) => m.id)).toEqual(['big/model-70b:free', 'small/model-8b:free', 'openrouter/free', 'dear/paid']);
    expect(looksFree('openrouter/free') && looksFree('a:free') && !looksFree('a')).toBe(true);
  });
  it('answers from the chosen model when it can', async () => {
    const { tryModel, options, events } = setup({ '*': 'hi' });
    expect(await ask(tryModel, 'openrouter/free', options)).toBe('hi');
    expect(events).toEqual([]);
  });
  it('remembers a 429, switches to the next free model and says so', async () => {
    const { tryModel, options, events, store } = setup({ 'openrouter/free': 429, '*': 'from big' });
    expect(await ask(tryModel, 'openrouter/free', options)).toBe('from big');
    expect(events.map((e) => e.kind)).toEqual(['limited', 'trying', 'answered']);
    expect(say(events[0])).toBe(`openrouter/free is rate limited (busy) until about ${clock(NOW + 30000)}.`);
    expect(say(events[1])).toBe('Trying the next free model that is not rate limited: Big 70B (1 of 4).');
    expect(say(events[2])).toContain('It cost nothing. Your chosen model stays openrouter/free');
    expect(store.get('limits')['openrouter/free']).toBe(NOW + 30000);
    // Next time the chosen model is still limited, so it is skipped without a call.
    tryModel.mockClear();
    await ask(tryModel, 'openrouter/free', options);
    expect(tryModel.mock.calls[0][0]).toBe('big/model-70b:free');
  });
  it('marks every free model after a long limit, then tries at most three paid ones', async () => {
    const { tryModel, options, events } = setup({ 'cheap/paid': 'paid answer', '*': 429 });
    tryModel.mockImplementationOnce(async () => { throw Object.assign(aiError(429, 'x'), { reset: String(NOW + 3600000) }); });
    expect(await ask(tryModel, 'big/model-70b:free', options)).toBe('paid answer');
    expect(events[0]).toMatchObject({ kind: 'limited', allFree: true });
    expect(say(events[0])).toContain("The free models' daily allowance is used up");
    expect(events[1]).toMatchObject({ kind: 'trying', model: 'cheap/paid', paid: true });
    expect(say(events[1])).toBe('Every free model is rate limited right now. Trying the cheapest paid model, Cheap, at $1.00 in and $2.00 out per million tokens (1 of 2). This uses your OpenRouter credits.');
    expect(say(events[2])).toContain('This reply used your OpenRouter credits.');
  });
  it('gives up with the soonest reset, and on 402 with the credits page', async () => {
    let s = setup({ '*': 429 });
    await expect(ask(s.tryModel, 'openrouter/free', s.options)).rejects.toMatchObject({ status: 429, message: expect.stringContaining('Try again after about') });
    expect(s.events.at(-1).kind).toBe('failed');
    expect(say(s.events.at(-1))).toContain('Could not switch models: every free model');
    s = setup({ 'openrouter/free': 429, 'big/model-70b:free': 500, '*': 402 });
    await expect(ask(s.tryModel, 'openrouter/free', s.options)).rejects.toMatchObject({ status: 402, message: expect.stringContaining('settings/credits') });
    s = setup({ '*': 402 });
    await expect(ask(s.tryModel, 'dear/paid', s.options)).rejects.toThrow('dear/paid is a paid model, and OpenRouter needs credits');
    s = setup({ '*': 401 });
    await expect(ask(s.tryModel, 'dear/paid', s.options)).rejects.toMatchObject({ status: 401 });
    s = setup({ '*': 500 });
    s.store.set('limits', { [ALL_FREE]: NOW + 1000, 'dear/paid': NOW + 1000 });
    await expect(ask(s.tryModel, 'big/model-70b:free', s.options)).rejects.toThrow(/unavailable right now\.$/);
  });
  it('skips a model whose limit began on the way', async () => {
    const s = setup({ 'openrouter/free': 429, '*': 500 });
    s.options.limits = { ...s.options.limits, limited: vi.fn().mockReturnValueOnce(false).mockReturnValue(true) };
    await expect(ask(s.tryModel, 'openrouter/free', s.options)).rejects.toMatchObject({ status: 429 });
    expect(s.tryModel).toHaveBeenCalledTimes(1);
  });
});

describe('rate-limit memory', () => {
  it('keeps the later limit, drops expired ones, and ignores a reset in the past', () => {
    const store = local('toy');
    const l = limits(store);
    store.set('limits', { old: NOW - 1, keep: NOW + 5 });
    expect(l.record('m', false, NOW + 90000, NOW)).toEqual([NOW + 90000, false]);
    expect(l.record('m', false, NOW - 5, NOW)).toEqual([NOW + 60000, false]);
    expect(store.get('limits')).toEqual({ keep: NOW + 5, m: NOW + 90000 });
    expect(l.until('m', true)).toEqual([NOW + 90000, 0]);
    expect(l.limited('m', false, NOW)).toBe(true);
    expect(l.limited('other', true, NOW)).toBe(false);
  });
});
