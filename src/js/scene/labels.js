// Callouts that explain the model: layer names beside the stack, and the parts of a layer
// once it is in focus. They are HTML pinned to 3D points, so they stay sharp and selectable.
import { Vector3 } from 'three';
import { LAYER_COUNT } from './model.js';

// Where each listed capability sits on its layer, in the layer's Blender X/Y (see build_architecture_stack.py).
// Order matches the lists in src/content/site.json.
const ITEM_ANCHORS = [
  [[-0.95, 0.85], [1.0, -0.2], [-0.9, -0.9], [1.0, 0.98], [0.3, -1.18]],
  [[0, -1.2], [0.95, -0.82], [-0.92, 0.82], [0.9, 0.86], [-0.95, -0.82]],
  [[1.0, 0.41], [0, 0], [1.3, -1.3], [-1.0, -0.41], [-0.41, 1.0]],
  [[0, -1.14], [-1.0, 0], [1.0, 0], [1.45, 0.68], [0, 1.14]],
  [[-1.0, 0.9], [1.0, 0.92], [1.0, -0.95], [-1.0, -0.95], [0, 1.22]],
  [[-1.1, 1.0], [1.05, -1.0], [-1.08, -1.0], [0, -1.32], [1.05, 1.0]],
];
const ITEM_HEIGHT = 0.28;
const TAG_REACH = 2.05; // how far to camera-right of a layer's centre its name sits
const TAG_HEIGHT = 0.12;
const SECURITY_RADIUS = 3.1;
const SECURITY_HEIGHT = 1.57;
const EDGE_GAP = 6; // px kept clear between a callout and the edge of the stage
const MARKER_GAP = 12; // px between a callout and the part it marks (matches the 0.5em offsets in 06-depth.css)

const createPin = (host, kind, text, index) => {
  const pin = document.createElement('span');
  pin.className = `pin pin--${kind}`;
  if (index !== undefined) pin.dataset.layer = String(index);
  pin.textContent = text;
  host.append(pin);
  return pin;
};

export const readLabelTexts = (section) => {
  const steps = [...section.querySelectorAll('[data-layer]')];
  const text = (el) => el?.textContent.trim() ?? '';
  const layerSteps = steps.filter((step) => step.dataset.layer !== 'security');
  const security = steps.find((step) => step.dataset.layer === 'security');
  return {
    layers: layerSteps.map((step) => ({
      name: `${text(step.querySelector('.arch-step__index'))} ${text(step.querySelector('h3'))}`,
      items: [...step.querySelectorAll('li')].map(text),
    })),
    security: security ? [...security.querySelectorAll('li')].map(text) : [],
  };
};

export const createLabels = (stack, camera, texts) => {
  const host = document.createElement('div');
  host.className = 'stage__labels';
  host.dir = 'ltr';
  host.setAttribute('aria-hidden', 'true');

  const tags = texts.layers.slice(0, LAYER_COUNT).map((layer, index) => createPin(host, 'layer', layer.name, index));
  const items = texts.layers.slice(0, LAYER_COUNT).map((layer, index) =>
    layer.items.slice(0, ITEM_ANCHORS[index].length).map((item) => createPin(host, 'item', item, index)));
  const security = texts.security.map((item) => createPin(host, 'security', item));

  const point = new Vector3();
  const right = new Vector3();
  const widths = new Map(); // callout text never changes, so each is measured once

  const widthOf = (pin) => {
    const known = widths.get(pin);
    if (known) return known;
    const measured = pin.offsetWidth;
    if (measured > 0) widths.set(pin, measured);
    return measured;
  };

  /** Layer names slide inward at the stage edge; part callouts flip to the other side of their marker. */
  const fitToStage = (pin, x, width) => {
    const pinWidth = widthOf(pin);
    const overflows = x + pinWidth + EDGE_GAP > width;
    if (pin.classList.contains('pin--layer')) return overflows ? Math.max(EDGE_GAP, width - pinWidth - EDGE_GAP) : x;
    pin.classList.toggle('is-flipped', overflows);
    return overflows ? x - pinWidth - MARKER_GAP : x;
  };

  const place = (pin, width, height, shown) => {
    point.project(camera);
    const visible = shown && point.z < 1;
    pin.classList.toggle('is-shown', visible);
    if (!visible) return;
    const x = fitToStage(pin, (point.x * 0.5 + 0.5) * width, width);
    const y = (-point.y * 0.5 + 0.5) * height;
    pin.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  return {
    host,
    /** Call after rendering, when world matrices are current. */
    update({ mode, focus }, width, height) {
      const overview = mode === 'hero' || (mode === 'architecture' && focus < 0);
      right.setFromMatrixColumn(camera.matrixWorld, 0);

      stack.layers.forEach((layer, index) => {
        layer.pivot.getWorldPosition(point);
        point.y += TAG_HEIGHT;
        point.addScaledVector(right, TAG_REACH);
        place(tags[index], width, height, overview);

        const focused = mode === 'architecture' && focus === index;
        items[index].forEach((pin, itemIndex) => {
          const [x, y] = ITEM_ANCHORS[index][itemIndex];
          layer.pivot.localToWorld(point.set(x, ITEM_HEIGHT, -y));
          place(pin, width, height, focused);
        });
      });

      const securityShown = mode === 'architecture' && focus === LAYER_COUNT;
      security.forEach((pin, index) => {
        const angle = (index / security.length) * Math.PI * 2 + 0.4;
        point.set(Math.cos(angle) * SECURITY_RADIUS, SECURITY_HEIGHT + Math.sin(angle * 2) * 0.5, Math.sin(angle) * SECURITY_RADIUS);
        place(pin, width, height, securityShown);
      });
    },
  };
};
