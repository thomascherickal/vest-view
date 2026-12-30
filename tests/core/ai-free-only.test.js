import { describe, it, expect, vi } from 'vitest';
import { ask, aiError } from '../../src/ai/fallback.js';
import { limits } from '../../src/ai/limits.js';
import { local } from '../../src/ai/local.js';
import { ranked } from '../../src/ai/rank.js';
import { MODELS } from './ai-helpers.js';

const NOW = Date.UTC(2027, 0, 15, 10);

describe('Only show free models', () => {
  it('never switches to a paid model, even when every free one is busy', async () => {
    localStorage.clear();
    const events = [];
    const tryModel = vi.fn(async () => { throw Object.assign(aiError(429, 'busy'), { reset: NOW + 3600000 }); });
    const options = { limits: limits(local('toy')), catalog: async () => ranked(MODELS), notify: (e) => events.push(e), now: () => NOW, freeOnly: true };
    await expect(ask(tryModel, 'big/model-70b:free', options)).rejects.toMatchObject({ status: 429 });
    expect(tryModel.mock.calls.map(([id]) => id).filter((id) => id.endsWith('/paid'))).toEqual([]);
    expect(events.some((e) => e.paid)).toBe(false);
  });
});
