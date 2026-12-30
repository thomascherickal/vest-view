// Writes the file list and a content hash into sw.js. Run after changing any shipped file.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function shippedFiles() {
  const found = ['index.html', 'manifest.webmanifest'];
  for (const dir of ['src', 'styles', 'icons']) {
    const names = await readdir(dir, { recursive: true, withFileTypes: true });
    found.push(...names.filter((e) => e.isFile() && !e.name.endsWith('.svg')).map((e) => `${e.parentPath}/${e.name}`));
  }
  return found.sort();
}

export async function build() {
  const files = await shippedFiles();
  const hash = createHash('sha256');
  for (const file of files) hash.update(file).update(await readFile(file));
  const list = ['./', ...files.map((f) => `./${f}`)].map((f) => `'${f}'`).join(', ');
  return (await readFile('sw.js', 'utf8'))
    .replace(/const VERSION = '.*';/, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`)
    .replace(/const FILES = \[.*\];/, `const FILES = [${list}];`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await writeFile('sw.js', await build());
