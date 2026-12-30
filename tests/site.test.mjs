import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { renderPage } from '../scripts/build-site.mjs';
import { esc, icon, tr } from '../scripts/templates/html.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (file) => JSON.parse(await readFile(path.join(ROOT, file), 'utf8'));
const site = await readJson('src/content/site.json');
const strings = await readJson('src/content/strings.json');
const html = renderPage(site, strings.en);

test('every interface string exists in both languages', () => {
  assert.deepEqual(Object.keys(strings.ar).sort(), Object.keys(strings.en).sort());
  for (const [key, value] of Object.entries(strings.ar)) assert.ok(value.trim(), `empty Arabic string: ${key}`);
});

test('every translated element in the page points at a known string', () => {
  const keys = [...html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 40);
  for (const key of keys) assert.ok(key in strings.en, `unknown string key: ${key}`);
});

test('page contains every section the navigation links to', () => {
  const targets = [...html.matchAll(/href="#([a-z-]+)"/g)].map((m) => m[1]);
  for (const id of new Set(targets)) assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
});

test('page carries all content from site.json', () => {
  for (const job of site.experience) assert.ok(html.includes(esc(job.company)), job.company);
  for (const project of site.projects) assert.ok(html.includes(esc(project.url)), project.url);
  for (const layer of site.archLayers) assert.ok(html.includes(`<h3>${esc(layer.name)}</h3>`), layer.name);
  for (const group of site.skillGroups) assert.ok(html.includes(esc(group.name)), group.name);
  assert.equal((html.match(/class="arch-step /g) ?? []).length, site.archLayers.length + 1);
});

test('page keeps the contact details and booking link', () => {
  for (const expected of ['mailto:shenulal@gmail.com', 'mailto:shenulal@hellopixels.com', 'tel:+971561814075',
    'https://wa.me/971589732454', 'https://calendly.com/shenulal-hellopixels/', 'assets/Shenulal_Prasanna_Bhaskaran_CV.docx']) {
    assert.ok(html.includes(expected), expected);
  }
});

test('page has no inline styles or inline handlers, so the strict CSP holds', () => {
  assert.doesNotMatch(html, /\sstyle="/);
  assert.doesNotMatch(html, /\son[a-z]+="/);
  assert.doesNotMatch(html, /<style[\s>]/);
});

test('every local file the page references exists', async () => {
  const refs = new Set();
  for (const match of html.matchAll(/(?:src|href)="((?:assets|js)\/[^"]+|site\.css)"/g)) refs.add(match[1]);
  for (const match of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const part of match[1].split(',')) refs.add(part.trim().split(' ')[0]);
  }
  assert.ok(refs.size > 25);
  await Promise.all([...refs].map((ref) => access(path.join(ROOT, ref))));
});

test('images declare their dimensions', () => {
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(tag, /\swidth="\d+"/, tag);
    assert.match(tag, /\sheight="\d+"/, tag);
  }
});

test('html helpers escape text and reject unknown keys', () => {
  assert.equal(esc(`<a href="x">Tom & 'Jerry'</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;');
  assert.equal(tr({ hi: 'A & B' }, 'hi', 'p'), '<p data-i18n="hi">A &amp; B</p>');
  assert.throws(() => tr({}, 'missing'), /Missing string/);
  assert.throws(() => icon('nope'), /Unknown icon/);
});

test('every technology tile points at a self-contained logo that ships with the site', async () => {
  const tiles = (html.match(/<div class="tech-tile /g) ?? []).length;
  const logos = [...html.matchAll(/<div class="tech-tile [^"]*">\s*<img src="(assets\/logos\/[a-z-]+\.svg)"/g)].map((m) => m[1]);
  assert.ok(tiles > 0);
  assert.equal(logos.length, tiles, 'a technology tile has no logo');
  assert.equal(new Set(logos).size, logos.length, 'a logo is used twice');
  for (const logo of logos) {
    const svg = await readFile(path.join(ROOT, logo), 'utf8');
    assert.doesNotMatch(svg, /<script|<image|<foreignObject|@import|\son[a-z]+\s*=/i, `${logo} carries active or embedded content`);
    // links and paint references may only point inside the file itself
    const references = [...svg.matchAll(/href\s*=\s*["']?([^"'\s>]*)|url\(\s*["']?([^"')\s]*)/gi)].map((m) => m[1] ?? m[2]);
    for (const reference of references) assert.ok(reference.startsWith('#'), `${logo} points outside itself: ${reference}`);
  }
});

test('skill groups are named once and list each skill once', () => {
  const names = site.skillGroups.map((group) => group.name);
  assert.equal(new Set(names).size, names.length);
  for (const group of site.skillGroups) {
    assert.ok(group.items.length > 0, `${group.name} is empty`);
    assert.equal(new Set(group.items).size, group.items.length, `${group.name} repeats a skill`);
  }
});
