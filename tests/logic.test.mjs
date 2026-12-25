import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildMailto, discussMessage, validateEnquiry } from '../src/js/contact.js';
import { isSupported, resolveInitialLang, translate } from '../src/js/i18n.js';
import { fitDistance, layerOffset } from '../src/js/scene/rig.js';

test('accepts a complete enquiry and trims it', () => {
  const { clean, invalid } = validateEnquiry({ name: '  Aisha  ', email: ' aisha@example.com ', message: ' Hello ' });
  assert.deepEqual(invalid, []);
  assert.deepEqual(clean, { name: 'Aisha', email: 'aisha@example.com', message: 'Hello' });
});

test('reports each missing or malformed field', () => {
  assert.deepEqual(validateEnquiry({ name: '', email: 'nope', message: '   ' }).invalid, ['name', 'email', 'message']);
  assert.deepEqual(validateEnquiry({ name: 'A', email: 'a@b', message: 'x' }).invalid, ['email']);
  assert.deepEqual(validateEnquiry({ name: 'A', email: 'a b@c.com', message: 'x' }).invalid, ['email']);
});

test('rejects over-long input', () => {
  const { invalid } = validateEnquiry({ name: 'n'.repeat(121), email: 'a@b.co', message: 'm'.repeat(4001) });
  assert.deepEqual(invalid, ['name', 'message']);
});

test('builds an encoded mailto link addressed to the owner', () => {
  const link = buildMailto({ name: 'Omar & Co', email: 'omar@example.com', message: 'Line 1\nLine 2?' });
  assert.ok(link.startsWith('mailto:shenulal@gmail.com?subject='));
  const params = new URLSearchParams(link.split('?')[1]);
  assert.equal(params.get('subject'), 'Portfolio enquiry from Omar & Co');
  assert.equal(params.get('body'), 'Line 1\nLine 2?\n\nOmar & Co\nomar@example.com');
});

test('keeps line breaks out of the mail subject', () => {
  const link = buildMailto({ name: 'Eve\r\nBcc: x@y.z', email: 'e@example.com', message: 'hi' });
  const subject = new URLSearchParams(link.split('?')[1]).get('subject');
  assert.doesNotMatch(subject, /[\r\n]/);
});

test('prefills the discussion topic', () => {
  assert.equal(discussMessage('Fractional / Interim CTO'), 'Hi Shenulal, I would like to discuss: Fractional / Interim CTO.');
});

test('picks the language from the URL, then storage, then English', () => {
  assert.equal(resolveInitialLang('?lang=ar', 'en'), 'ar');
  assert.equal(resolveInitialLang('', 'ar'), 'ar');
  assert.equal(resolveInitialLang('?lang=fr', null), 'en');
  assert.equal(resolveInitialLang('', 'constructor'), 'en');
  assert.equal(isSupported('toString'), false);
});

test('falls back to English for an unknown language or key', () => {
  assert.equal(translate('ar', 'about'), 'نبذة');
  assert.equal(translate('xx', 'about'), 'About');
  assert.equal(translate('en', 'no-such-key'), '');
});

test('layers spread symmetrically around the middle of the stack', () => {
  assert.equal(layerOffset(0, 0), 0);
  assert.ok(layerOffset(0, 1) > 0 && layerOffset(5, 1) < 0);
  assert.ok(Math.abs(layerOffset(0, 1) + layerOffset(5, 1)) < 1e-9);
  assert.ok(Math.abs(layerOffset(2, 1) + layerOffset(3, 1)) < 1e-9);
});

test('camera backs away on narrow stages so the model stays in frame', () => {
  const wide = fitDistance(3.75, 3.7, 1.6);
  const narrow = fitDistance(3.75, 3.7, 0.6);
  assert.ok(narrow > wide);
  assert.ok(fitDistance(3.75, 6, 1) > fitDistance(3.75, 3.7, 1));
});

// ---- depth and layer mapping ----
import { tiltFor } from '../src/js/depth.js';
import { layersFor, layerStack } from '../scripts/templates/layers.mjs';

test('tiltFor is flat at the centre of the box and strongest at its corners', () => {
  const rect = { left: 100, top: 100, width: 200, height: 100 };

  const centre = tiltFor(rect, 200, 150, 8);
  const corner = tiltFor(rect, 300, 100, 8);

  assert.equal(Math.abs(centre.rotateX), 0);
  assert.equal(Math.abs(centre.rotateY), 0);
  assert.deepEqual(corner, { rotateX: 8, rotateY: 8 });
});

test('tiltFor clamps a pointer outside the box to the maximum tilt', () => {
  const rect = { left: 0, top: 0, width: 100, height: 100 };

  const tilt = tiltFor(rect, 900, -400, 5);

  assert.deepEqual(tilt, { rotateX: 5, rotateY: 5 });
});

test('layersFor returns each used layer once, in stack order, ignoring unknown technologies', () => {
  const map = { React: 0, FastAPI: 2, Milvus: 4, Flutter: 0 };

  const layers = layersFor(['Milvus', 'Flutter', 'React', 'Unknown', 'FastAPI'], map);

  assert.deepEqual(layers, [0, 2, 4]);
});

test('layerStack lights only the plates a project used and names them', async () => {
  const { default: site } = await import('../src/content/site.json', { with: { type: 'json' } });

  const html = layerStack(['Kafka', 'Spark'], site);

  assert.equal((html.match(/is-lit/g) ?? []).length, 2);
  assert.match(html, /Event Backbone/);
  assert.match(html, /Data &amp; AI/);
  assert.equal(layerStack(['Unmapped'], site), '');
});

test('every project technology is mapped to an architecture layer', async () => {
  const { default: site } = await import('../src/content/site.json', { with: { type: 'json' } });

  const unmapped = site.projects.flatMap((project) => project.stack).filter((tech) => !(tech in site.stackLayers));

  assert.deepEqual(unmapped, []);
});

// ---- discuss buttons keep what the visitor wrote ----
import { withTopic } from '../src/js/contact.js';

test('withTopic fills an empty message and replaces an earlier topic line', () => {
  const first = withTopic('  ', discussMessage('Fractional CTO'));
  const second = withTopic(first, discussMessage('AI Strategy'));

  assert.equal(first, 'Hi Shenulal, I would like to discuss: Fractional CTO.');
  assert.equal(second, 'Hi Shenulal, I would like to discuss: AI Strategy.');
});

test('withTopic keeps text the visitor already typed', () => {
  const typed = 'We are tendering for a fleet platform in Riyadh.';

  const withFirst = withTopic(typed, discussMessage('Bid & RFP'));
  const withSecond = withTopic(withFirst, discussMessage('Architecture Review'));

  assert.equal(withFirst, `Hi Shenulal, I would like to discuss: Bid & RFP.\n\n${typed}`);
  assert.equal(withSecond, `Hi Shenulal, I would like to discuss: Architecture Review.\n\n${typed}`);
});
