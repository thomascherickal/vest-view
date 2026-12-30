// Puts one deliberate fault at a time into the rules, checks a test fails, then restores the file.
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const faults = JSON.parse(await readFile('tests/faults.json', 'utf8'));
const survived = [];
for (const [file, find, replace] of faults) {
  const original = await readFile(file, 'utf8');
  if (!original.includes(find)) throw new Error(`Fault does not apply to ${file}: ${find}`);
  try {
    await writeFile(file, original.replace(find, () => replace));
    const run = spawnSync('npx', ['vitest', 'run', 'tests/rules'], { stdio: 'pipe' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught  ' : 'SURVIVED'} ${file}: ${find} -> ${replace}`);
    if (!caught) survived.push(find);
  } finally {
    await writeFile(file, original);
  }
}
console.log(`${faults.length - survived.length} of ${faults.length} faults caught.`);
process.exitCode = survived.length ? 1 : 0;
