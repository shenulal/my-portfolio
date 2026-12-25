// Generates index.html and site.css from src/. Run with `npm run site`.
// Content lives in src/content/site.json; translated interface strings in src/content/strings.json.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { head, nav } from './templates/head.mjs';
import { hero, stack, about, services } from './templates/intro.mjs';
import { experience, expertise, architecture } from './templates/career.mjs';
import { projects, lab, contact, footer } from './templates/work.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (file) => JSON.parse(await readFile(path.join(ROOT, file), 'utf8'));

export const renderPage = (site, strings) => [
  head(),
  '<body>',
  nav(strings),
  '<main id="main">',
  hero(strings, site),
  stack(strings),
  about(strings, site),
  services(strings, site),
  experience(strings, site),
  expertise(strings, site),
  architecture(strings, site),
  projects(strings, site),
  lab(strings, site),
  contact(strings),
  '</main>',
  footer(strings),
  '</body>',
  '</html>',
  '',
].join('\n');

const buildCss = async () => {
  const dir = path.join(ROOT, 'src/styles');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.css')).sort();
  const parts = await Promise.all(files.map((f) => readFile(path.join(dir, f), 'utf8')));
  return parts.join('\n');
};

const main = async () => {
  const [site, strings] = await Promise.all([readJson('src/content/site.json'), readJson('src/content/strings.json')]);
  const html = renderPage(site, strings.en);
  const css = await buildCss();
  await Promise.all([
    writeFile(path.join(ROOT, 'index.html'), html),
    writeFile(path.join(ROOT, 'site.css'), css),
  ]);
  console.log(`index.html ${(html.length / 1024).toFixed(1)} kB, site.css ${(css.length / 1024).toFixed(1)} kB`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
