// A tiny static server that mimics GitHub Pages: the app lives under /<folder name>/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { basename, extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const slug = basename(process.cwd());
export const PORT = JSON.parse(await readFile('package.json', 'utf8')).config.port;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.md': 'text/markdown' };
export const serve = (port) => createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === `/${slug}` || path === '/') return response.writeHead(302, { location: `/${slug}/` }).end();
  if (!path.startsWith(`/${slug}/`)) return response.writeHead(404).end('Not found');
  const file = normalize(path.slice(slug.length + 2) || 'index.html');
  try {
    const body = await readFile(join(process.cwd(), file));
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1');

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = PORT;
  serve(port).on('listening', () => console.log(`http://localhost:${port}/${slug}/`));
}
