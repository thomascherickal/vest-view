/** Exact decimals: typed text becomes a BigInt scaled by SCALE; money comes out in whole minor units. */
export const SCALE = 1000000n;
export const HUNDRED = 100n * SCALE;

// Plain digits, or digits grouped in the western (1,000,000) or Indian (10,00,000) way.
const NUMBER = /^(\d+|\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})*,\d{3})?(\.\d{0,6})?$/;

/** "1,000.5" to 1000500000n. Returns null for anything unclear, such as "12,50" or "abc". */
export function dec(text) {
  const clean = String(text).trim();
  if (!/\d/.test(clean) || !NUMBER.test(clean)) return null;
  const [whole, part = ''] = clean.replaceAll(',', '').split('.');
  const value = BigInt(whole || '0') * SCALE + BigInt(part.padEnd(6, '0'));
  return value <= 10n ** 21n ? value : null;
}

/** Division that rounds half up. Both numbers must be zero or more. */
export const divRound = (n, d) => (2n * n + d) / (2n * d);

export const digits = (currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
export const unit = (currency) => 10n ** BigInt(digits(currency));

export function format(minor, currency) {
  const places = digits(currency);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, { minimumFractionDigits: places, maximumFractionDigits: places }).format(minor / 10 ** places);
}

/** No grouping, for spreadsheets. */
export const plain = (minor, currency) => (minor / 10 ** digits(currency)).toFixed(digits(currency));
