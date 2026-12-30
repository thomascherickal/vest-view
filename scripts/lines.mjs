// Fails when a script or test file has more than 100 lines.
import { readdir, readFile } from 'node:fs/promises';

const names = (await readdir('.', { recursive: true })).filter((f) => /\.m?js$/.test(f) && !/^(node_modules|coverage|test-results|playwright-report)\//.test(f));
const long = [];
for (const name of names) {
  const lines = (await readFile(name, 'utf8')).trimEnd().split('\n').length;
  if (lines > 100) long.push(`${name}: ${lines} lines`);
}
console.log(long.length ? long.join('\n') : `${names.length} files, all within 100 lines.`);
process.exitCode = long.length ? 1 : 0;
