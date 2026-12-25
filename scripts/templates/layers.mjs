// Which layers of the reference architecture a piece of work touched, shown as a small stack with those plates lit.
import { esc } from './html.mjs';

/** Layer indexes (0 = Experience … 5 = Platform) used by a technology list, in stack order, without repeats. */
export const layersFor = (stack, stackLayers) => {
  const used = new Set(stack.map((tech) => stackLayers[tech]).filter((layer) => Number.isInteger(layer)));
  return [...used].sort((a, b) => a - b);
};

export const layerStack = (stack, site) => {
  const used = layersFor(stack, site.stackLayers);
  if (used.length === 0) return '';
  const plates = site.archLayers.map((_, index) =>
    `<span class="mini-stack__plate${used.includes(index) ? ' is-lit' : ''}" data-layer="${index}"></span>`).join('');
  const names = used.map((index) => `<li data-layer="${index}">${esc(site.archLayers[index].name)}</li>`).join('');
  return `<div class="layers-used">
            <span class="mini-stack" aria-hidden="true">${plates}</span>
            <ul class="layers-used__names" aria-label="Architecture layers used">${names}</ul>
          </div>`;
};
