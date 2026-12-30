/** Calendar days as "YYYY-MM-DD" text, split by hand so no time zone can move them. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function parseDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m) ? { y, m, d } : null;
}

const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** The same day `count` months later, held to the end of a shorter month. */
export function addMonths(text, count) {
  const { y, m, d } = parseDate(text);
  const total = y * 12 + (m - 1) + count;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, daysIn(year, month))).padStart(2, '0')}`;
}

export function pretty(text) {
  const { y, m, d } = parseDate(text);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
