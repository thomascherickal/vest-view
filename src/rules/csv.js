import { plain } from './money.js';

// A leading =, +, - or @ would run as a formula in a spreadsheet.
const cell = (value) => {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const COLUMNS = [['base', 'Base'], ['bonus', 'Bonus'], ['signOn', 'Sign-on'], ['equity', 'Equity (face)'], ['equityCautious', 'Equity (cautious)'],
  ['benefits', 'Benefits'], ['face', 'Face total'], ['cautious', 'Cautious total']];

export function yearCsv(offer, rows, price = 100) {
  const lines = [
    ['Offer', offer.name],
    ['Currency', offer.currency],
    ['Share price, percent of today', price],
    ['Estimates before tax. Not financial, tax or legal advice.'],
    ['Year', ...COLUMNS.map(([, label]) => label)],
    ...rows.map((r) => [r.year, ...COLUMNS.map(([key]) => plain(r[key], offer.currency))]),
  ];
  return `${lines.map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`;
}
