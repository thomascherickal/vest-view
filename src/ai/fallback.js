/**
 * When a model is rate limited (HTTP 429), switch to the next free model that is not, and only when every free
 * model is limited, to the three cheapest paid ones (a port of llm_fallback.py and fallback_messages.py).
 * Each step goes to notify(event); the chosen model is never replaced, so it is tried first again next time.
 */
import { ROUTER } from './rank.js';

export const CREDITS = 'https://openrouter.ai/settings/credits';
const PAID_TRIES = 3;

export const looksFree = (id) => id === ROUTER || id.endsWith(':free');
export const aiError = (status, message) => Object.assign(new Error(message), { status });
export const clock = (ms) => new Date(ms).toTimeString().slice(0, 5);

/** Free models after the chosen one in capability order, wrapping round; the router last; then paid ones. */
export function chain(selected, free, paid) {
  const ids = free.map((m) => m.id);
  const at = ids.includes(selected) ? ids.indexOf(selected) + 1 : 0;
  const order = [...free.slice(at), ...free.slice(0, Math.max(at - 1, 0))].filter((m) => m.id !== selected);
  return [...order.filter((m) => m.id !== ROUTER), ...order.filter((m) => m.id === ROUTER), ...paid.filter((m) => m.id !== selected)];
}

export function describe(event) {
  if (event.kind === 'limited') {
    if (event.allFree) return `The free models' daily allowance is used up until about ${clock(event.until)}, so every free model is rate limited.`;
    return `${event.model} is rate limited (busy) until about ${clock(event.until)}.`;
  }
  if (event.kind === 'trying') {
    const where = `(${event.step} of ${event.total})`;
    if (event.paid) {
      return `Every free model is rate limited right now. Trying the cheapest paid model, ${event.name}, at $${event.priceIn.toFixed(2)} in and $${event.priceOut.toFixed(2)} out per million tokens ${where}. This uses your OpenRouter credits.`;
    }
    return `Trying the next free model that is not rate limited: ${event.name} ${where}.`;
  }
  if (event.kind === 'answered') {
    const cost = event.paid ? 'This reply used your OpenRouter credits.' : 'It cost nothing.';
    return `${event.model} answered. ${cost} Your chosen model stays ${event.chosen}: the app tries it first again next time.`;
  }
  return `Could not switch models: ${event.reason}.`;
}

function giveUp(notify, reason, status) {
  notify({ kind: 'failed', reason });
  throw aiError(status, `Could not switch models: ${reason}.`);
}

/** tryModel(id) resolves to the reply; its errors carry .status and, for 429, .reset (ms since 1970). */
export async function ask(tryModel, selected, { limits, catalog, notify, now, freeOnly = false }) {
  const free = looksFree(selected);
  const [mine, everyone] = limits.until(selected, free);
  if (Math.max(mine, everyone) > now()) {
    notify({ kind: 'limited', model: selected, until: Math.max(mine, everyone), allFree: everyone > now() });
  } else {
    try {
      return await tryModel(selected);
    } catch (error) {
      if (error.status === 402) {
        throw aiError(402, `${selected} is a paid model, and OpenRouter needs credits for it (HTTP 402). Add credits at ${CREDITS}, or choose a free model.`);
      }
      if (error.status !== 429) throw error;
      const [until, allFree] = limits.record(selected, free, error.reset, now());
      notify({ kind: 'limited', model: selected, until, allFree });
    }
  }
  const { free: frees, paid } = await catalog();
  let ready = chain(selected, frees, paid).filter((m) => !limits.limited(m.id, m.free, now()));
  ready = [...ready.filter((m) => m.free), ...ready.filter((m) => !m.free).slice(0, freeOnly ? 0 : PAID_TRIES)];
  let soonest = 0;
  for (const [i, model] of ready.entries()) {
    const step = { step: i + 1, total: ready.length, paid: !model.free };
    if (limits.limited(model.id, model.free, now())) continue; // the daily allowance ran out on the way
    notify({ kind: 'trying', model: model.id, name: model.name, priceIn: model.priceIn, priceOut: model.priceOut, ...step });
    try {
      const reply = await tryModel(model.id);
      notify({ kind: 'answered', model: model.id, chosen: selected, ...step });
      return reply;
    } catch (error) {
      if (error.status === 402) giveUp(notify, `OpenRouter needs credits for that (HTTP 402). Add credits at ${CREDITS}, or wait for the free models' limit to reset`, 402);
      if (error.status === 429) {
        const [until, allFree] = limits.record(model.id, model.free, error.reset, now());
        soonest = Math.min(until, soonest || until);
        notify({ kind: 'limited', model: model.id, until, allFree });
      }
    }
  }
  const when = soonest ? `. Try again after about ${clock(soonest)}` : '';
  return giveUp(notify, `every free model and the cheapest paid models are rate limited or unavailable right now${when}`, 429);
}
