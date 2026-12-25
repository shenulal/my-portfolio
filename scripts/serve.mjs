// Minimal static file server for local preview: `npm run preview` then open http://127.0.0.1:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 4173);
const LOCAL_ONLY_SKIP = new Set(['Strict-Transport-Security']);

// Send the same security headers as production (vercel.json) so the CSP is exercised locally.
const loadSiteHeaders = async () => {
  const config = JSON.parse(await readFile(path.join(ROOT, 'vercel.json'), 'utf8'));
  const global = config.headers.find((rule) => rule.source === '/(.*)')?.headers ?? [];
  return Object.fromEntries(global.filter((h) => !LOCAL_ONLY_SKIP.has(h.key)).map((h) => [h.key, h.value]));
};
const SITE_HEADERS = await loadSiteHeaders();
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  let relative;
  try {
    relative = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }
  const file = path.join(ROOT, relative);
  if (!file.startsWith(ROOT + path.sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { ...SITE_HEADERS, 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Preview at http://127.0.0.1:${PORT}`));
