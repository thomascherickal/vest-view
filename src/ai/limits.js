/**
 * Which models are rate limited, and until when (a port of openrouter_limits.py), in localStorage. Times are in
 * milliseconds. Free models allow about 20 requests a minute and 50 a day; a free model limited for more than two
 * minutes means the daily allowance is used up, so every free model is marked until the reset.
 */
export const ALL_FREE = '*free*';
const DAILY = 120000;

export function limits(store) {
  const read = () => store.get('limits', {});
  const until = (model, free) => [Number(read()[model]) || 0, free ? Number(read()[ALL_FREE]) || 0 : 0];
  const mark = (model, when, now) => {
    const data = Object.fromEntries(Object.entries(read()).filter(([, v]) => Number(v) > now));
    data[model] = Math.max(when, data[model] ?? 0);
    store.set('limits', data);
  };
  return {
    until,
    limited: (model, free, now) => Math.max(...until(model, free)) > now,
    /** Marks the model (and every free model, for the daily allowance). Returns [until, allFree]. */
    record(model, free, reset, now) {
      const when = Number(reset) > now ? Number(reset) : now + 60000;
      mark(model, when, now);
      const allFree = free && when - now > DAILY;
      if (allFree) mark(ALL_FREE, when, now);
      return [when, allFree];
    },
  };
}
