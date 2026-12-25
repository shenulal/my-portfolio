// Bundles the browser scripts into js/. Run with `npm run scene`.
// app.js stays small; the three.js scene is split out and only fetched when it can run.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFile, readdir, rm } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js');

await rm(OUT, { recursive: true, force: true });
await build({
  entryPoints: [path.join(ROOT, 'src/js/app.js')],
  outdir: OUT,
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  target: ['es2022'],
  chunkNames: 'chunks/[name]-[hash]',
  legalComments: 'none',
  logLevel: 'warning',
});

const report = async (dir) => {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await report(full);
    else {
      const bytes = await readFile(full);
      console.log(`${path.relative(ROOT, full)}  ${(bytes.length / 1024).toFixed(1)} kB  (${(gzipSync(bytes).length / 1024).toFixed(1)} kB gzip)`);
    }
  }
};
await report(OUT);
