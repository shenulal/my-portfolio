import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { clamp01, pinProgress, PIN_QUERY } from '../src/js/scroll.js';
import { activeIndex, offsetForCard, pinTopFor, tallest } from '../src/js/flow.js';
import { nextTabIndex } from '../src/js/tabs.js';
import { createRandom, needsRedraw, starCount } from '../src/js/stars.js';
import { flow } from '../scripts/templates/flow.mjs';

test('clamp01 keeps a value inside 0 to 1', () => {
  assert.equal(clamp01(-0.4), 0);
  assert.equal(clamp01(0.25), 0.25);
  assert.equal(clamp01(3), 1);
});

test('pinProgress runs from 0 when the section reaches the top to 1 when its end reaches the bottom', () => {
  assert.equal(pinProgress(0, 3000, 1000), 0);
  assert.equal(pinProgress(-1000, 3000, 1000), 0.5);
  assert.equal(pinProgress(-2000, 3000, 1000), 1);
});

test('pinProgress stays inside 0 to 1 before and after the section', () => {
  assert.equal(pinProgress(400, 3000, 1000), 0);
  assert.equal(pinProgress(-5000, 3000, 1000), 1);
});

test('pinProgress is 0 for a section no taller than the screen', () => {
  assert.equal(pinProgress(-200, 800, 1000), 0);
  assert.equal(pinProgress(-200, 1000, 1000), 0);
});

test('pinProgress follows a short pin that sticks part-way down the screen', () => {
  // a 400px pin that sticks 250px down, inside a 1600px section: 1200px of travel
  assert.equal(pinProgress(250, 1600, 400, 250), 0);
  assert.equal(pinProgress(-350, 1600, 400, 250), 0.5);
  assert.equal(pinProgress(-950, 1600, 400, 250), 1);
  assert.equal(pinProgress(600, 1600, 400, 250), 0);
});

test('pinTopFor centres the pin but keeps it below the navigation bar', () => {
  assert.equal(pinTopFor(900, 500, 76), 200);
  assert.equal(pinTopFor(901, 500, 76), 201); // rounds to a whole pixel
  assert.equal(pinTopFor(650, 560, 76), 76);
  assert.equal(pinTopFor(650, 800, 76), 76);
});

test('pinProgress is 0 when a short pin fills its whole section', () => {
  assert.equal(pinProgress(-100, 400, 400, 200), 0);
  assert.equal(pinProgress(-100, 300, 400, 200), 0);
});

test('offsetForCard for a single card is where the pin starts to stick', () => {
  assert.equal(offsetForCard(0, 1, 5000, 1900, 420, 240), 4760);
});

test('tallest is the height of the tallest card, and 0 with no cards', () => {
  assert.equal(tallest([260, 305, 280]), 305);
  assert.equal(tallest([]), 0);
});

test('offsetForCard and pinProgress agree for a short pin', () => {
  const [top, height, pinHeight, pinTop, count] = [5000, 1900, 420, 240, 6];
  for (let index = 0; index < count; index += 1) {
    const offset = offsetForCard(index, count, top, height, pinHeight, pinTop);
    assert.ok(Math.abs(activeIndex(pinProgress(top - offset, height, pinHeight, pinTop), count) - index) < 1e-9);
  }
});

test('activeIndex maps scroll progress onto the cards', () => {
  assert.equal(activeIndex(0, 6), 0);
  assert.equal(activeIndex(0.5, 5), 2);
  assert.equal(activeIndex(1, 6), 5);
  assert.equal(activeIndex(0.7, 1), 0);
  assert.equal(activeIndex(0.7, 0), 0);
});

test('offsetForCard is the inverse of activeIndex', () => {
  const [top, height, viewport, count] = [5000, 4000, 1000, 4];
  for (let index = 0; index < count; index += 1) {
    const offset = offsetForCard(index, count, top, height, viewport);
    assert.equal(activeIndex(pinProgress(top - offset, height, viewport), count), index);
  }
  assert.equal(offsetForCard(0, 1, top, height, viewport), top);
});

test('nextTabIndex moves with the left and right arrows and wraps round', () => {
  assert.equal(nextTabIndex(0, 'ArrowRight', 4), 1);
  assert.equal(nextTabIndex(3, 'ArrowRight', 4), 0);
  assert.equal(nextTabIndex(0, 'ArrowLeft', 4), 3);
});

test('nextTabIndex leaves the up and down arrows to the page, so they still scroll', () => {
  assert.equal(nextTabIndex(1, 'ArrowDown', 4), 1);
  assert.equal(nextTabIndex(1, 'ArrowUp', 4), 1);
});

test('nextTabIndex mirrors the arrows in right-to-left text', () => {
  assert.equal(nextTabIndex(1, 'ArrowLeft', 4, true), 2);
  assert.equal(nextTabIndex(1, 'ArrowRight', 4, true), 0);
});

test('nextTabIndex jumps to the ends with Home and End and ignores other keys', () => {
  assert.equal(nextTabIndex(2, 'Home', 5), 0);
  assert.equal(nextTabIndex(2, 'End', 5), 4);
  assert.equal(nextTabIndex(2, 'Enter', 5), 2);
  assert.equal(nextTabIndex(2, 'a', 5), 2);
});

test('createRandom repeats the same sequence for the same seed, inside 0 to 1', () => {
  const first = createRandom(7);
  const second = createRandom(7);
  const values = Array.from({ length: 200 }, () => first());
  assert.deepEqual(values, Array.from({ length: 200 }, () => second()));
  assert.ok(values.every((value) => value >= 0 && value < 1));
  assert.notDeepEqual(values.slice(0, 5), Array.from({ length: 5 }, createRandom(8)));
});

test('starCount grows with the screen area', () => {
  assert.equal(starCount(0, 0), 0);
  assert.ok(starCount(1440, 900) > starCount(375, 812));
  assert.equal(starCount(1000, 1000), 190);
});

test('needsRedraw ignores address-bar height changes but not real resizes', () => {
  const drawn = { width: 390, height: 760 };
  assert.equal(needsRedraw(drawn, { width: 390, height: 820 }), false);
  assert.equal(needsRedraw(drawn, { width: 390, height: 1000 }), true);
  assert.equal(needsRedraw(drawn, { width: 844, height: 760 }), true);
  assert.equal(needsRedraw(drawn, drawn), false);
});

test('flow template renders one list item per card, in order, with its label', () => {
  const html = flow({ head: '<h2>Work</h2>', label: 'Featured work', cards: ['<h3>One</h3>', '<h3>Two</h3>', '<h3>Three</h3>'] });
  assert.equal(html.match(/<li class="flow__card glass">/g).length, 3);
  assert.ok(html.indexOf('One') < html.indexOf('Two') && html.indexOf('Two') < html.indexOf('Three'));
  assert.match(html, /<ol class="flow__track" aria-label="Featured work" lang="en">/);
  assert.match(html, /role="group" aria-label="Choose a card" data-flow-dots/);
});

test('flow template escapes its label', () => {
  const html = flow({ head: '', label: 'Fish & "chips"', cards: ['a', 'b'] });
  assert.ok(html.includes('aria-label="Fish &amp; &quot;chips&quot;"'));
});

test('the pinned-layout media query is the same in the script and the stylesheet', async () => {
  const css = await readFile(new URL('../src/styles/07-space.css', import.meta.url), 'utf8');
  assert.ok(css.includes(`@media ${PIN_QUERY} {`), 'stylesheet must gate the pinned layouts with PIN_QUERY');
});

test('page has the reference-style hero, carousels and skills tabs wired up', async () => {
  const [html, site] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../src/content/site.json', import.meta.url), 'utf8').then(JSON.parse),
  ]);
  assert.match(html, /<section class="hero" id="top"[^>]*data-hero/);
  assert.match(html, /data-hero-pitch/);
  for (const chip of site.heroChips) assert.ok(html.includes(chip.replace(/&/g, '&amp;')), `hero chip missing: ${chip}`);
  assert.equal(html.match(/data-flow>/g).length, 3);
  assert.equal(html.match(/class="flow__card glass"/g).length, site.services.length + site.experience.length + site.projects.length);
  assert.equal(html.match(/role="tab" /g).length, site.skillGroups.length);
  assert.equal(html.match(/role="tabpanel"/g).length, site.skillGroups.length);
  for (const [, id] of html.matchAll(/aria-controls="(skill-panel-\d+)"/g)) assert.ok(html.includes(`id="${id}"`), `tab points at a missing panel: ${id}`);
});
