/**
 * OpenRouter's models in the order the app offers them (a port of openrouter_ranking.py): text-only models with
 * valid prices; free first, most capable first, the router at the top; then paid, cheapest first.
 */
export const ROUTER = 'openrouter/free';
export const ROUTER_LABEL = 'Pick for me (recommended): OpenRouter chooses a free model that is working now';
const SIZE = /(\d+(?:\.\d+)?)b(?![a-z])/g;

// Number(null) and Number('') are 0, which would make a missing price look free.
const amount = (v) => ((typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN);

/** [in, out] dollars per million tokens and dollars per request, or null when a price is missing or odd. */
export function prices(entry) {
  const table = entry?.pricing ?? {};
  const found = [amount(table.prompt), amount(table.completion), table.request ? amount(table.request) : 0];
  if (found.some((n) => !Number.isFinite(n) || n < 0)) return null;
  return [found[0] * 1e6, found[1] * 1e6, found[2]];
}

export function writesText(entry) {
  const out = entry.architecture?.output_modalities;
  return (out?.length ? out : ['text']).join() === 'text';
}

/** The published intelligence score; else the mean of the other published scores; else null. */
export function benchmark(entry) {
  const scores = entry?.benchmarks?.artificial_analysis ?? {};
  if (typeof scores.intelligence_index === 'number') return scores.intelligence_index;
  const rest = Object.entries(scores).filter(([k, v]) => k !== 'openness_index' && typeof v === 'number').map(([, v]) => v);
  return rest.length ? rest.reduce((a, b) => a + b, 0) / rest.length : null;
}

export const size = (id) => Math.max(0, ...[...id.toLowerCase().matchAll(SIZE)].map((m) => Number(m[1])));

function build(entry, byId) {
  const twin = byId.get(entry.id.replace(/:free$/, ''));
  const [priceIn, priceOut, request] = prices(entry);
  return {
    id: entry.id,
    name: String(entry.name || entry.id).replace(' (free)', ''),
    context: Number(entry.context_length) || 0,
    priceIn, priceOut, request,
    score: benchmark(entry) ?? benchmark(twin),
    free: !(priceIn || priceOut || request),
    // The extra sort keys of the free list: the paid twin's price and how new it is.
    twinPrice: (prices(twin) ?? [0, 0]).slice(0, 2).reduce((a, b) => a + b, 0),
    created: Number(entry.created) || 0,
  };
}

const compare = (a, b) => {
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
};
const capability = (m) => [m.id !== ROUTER, m.score === null, -(m.score ?? 0), -size(m.id), -m.twinPrice, -m.context, -m.created, m.name];
const cost = (m) => [m.priceIn + m.priceOut, m.request, m.name];

/** {free, paid}: slim records, small enough to keep in localStorage. */
export function ranked(data) {
  const entries = (Array.isArray(data) ? data : []).filter((e) => e && typeof e === 'object' && typeof e.id === 'string');
  const byId = new Map(entries.map((e) => [e.id, e]));
  const models = entries.filter((e) => writesText(e) && prices(e)).map((e) => build(e, byId));
  const slim = ({ twinPrice, created, ...rest }) => rest;
  return {
    free: models.filter((m) => m.free).sort((a, b) => compare(capability(a), capability(b))).map(slim),
    paid: models.filter((m) => !m.free).sort((a, b) => compare(cost(a), cost(b))).map(slim),
  };
}

export function label(model) {
  if (model.id === ROUTER) return ROUTER_LABEL;
  if (model.free) return `${model.name} | Free`;
  return `${model.name} | $${model.priceIn.toFixed(2)} in / $${model.priceOut.toFixed(2)} out per million tokens`;
}
