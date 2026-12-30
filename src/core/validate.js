/**
 * Checks a value against a small spec and returns a clean copy (unknown keys dropped).
 * Spec: 'str' | 'num' | 'bool' | {list: spec} | {oneOf: [...]} | {opt: spec} | {field: spec}.
 */
const MAX_TEXT = 200000;
const TYPES = {
  str: (v) => typeof v === 'string' && v.length <= MAX_TEXT,
  num: (v) => Number.isFinite(v),
  bool: (v) => typeof v === 'boolean',
};

const fail = (path, want) => {
  throw new Error(`"${path}" should be ${want}`);
};

export function clean(value, spec, path = 'data') {
  if (typeof spec === 'string') {
    if (!TYPES[spec](value)) fail(path, { str: 'text', num: 'a number', bool: 'true or false' }[spec]);
    return value;
  }
  if ('opt' in spec) return value === undefined || value === null ? value : clean(value, spec.opt, path);
  if ('oneOf' in spec) return spec.oneOf.includes(value) ? value : fail(path, `one of ${spec.oneOf.join(', ')}`);
  if ('list' in spec) {
    if (!Array.isArray(value)) fail(path, 'a list');
    return value.map((item, i) => clean(item, spec.list, `${path}[${i}]`));
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'a record');
  const out = {};
  for (const [key, sub] of Object.entries(spec)) {
    const result = clean(value[key], sub, `${path}.${key}`);
    if (result !== undefined) out[key] = result;
  }
  return out;
}
