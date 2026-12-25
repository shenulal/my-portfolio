// Card carousels: a pinned section whose cards swing past in 3D as the page scrolls.
import { isPinned, onScrollFrame, pinProgress } from './scroll.js';

const ACTIVE_WITHIN = 0.5; // a card is "the current one" within half a step of centre
const TOP_LAYER = 100;

/** Fractional index of the card at centre stage for a given scroll progress. */
export const activeIndex = (progress, count) => progress * Math.max(count - 1, 0);

/** Page offset that puts card `index` at centre stage. */
export const offsetForCard = (index, count, sectionTop, sectionHeight, viewportHeight) =>
  sectionTop + (count > 1 ? index / (count - 1) : 0) * (sectionHeight - viewportHeight);

const createDots = (host, cards, goTo) => cards.map((card, index) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'flow__dot';
  dot.setAttribute('aria-label', card.querySelector('h3')?.textContent.trim() ?? `Card ${index + 1}`);
  dot.addEventListener('click', () => goTo(index, 'smooth'));
  host.append(dot);
  return dot;
});

const initFlow = (flow) => {
  const cards = [...flow.querySelectorAll('.flow__card')];
  const dotsHost = flow.querySelector('[data-flow-dots]');
  if (cards.length < 2 || !dotsHost) return;
  flow.style.setProperty('--n', String(cards.length));
  flow.classList.add('is-flow');
  let current = -1;

  const goTo = (index, behavior) => {
    const top = flow.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: offsetForCard(index, cards.length, top, flow.offsetHeight, window.innerHeight), behavior });
  };
  const dots = createDots(dotsHost, cards, goTo);

  onScrollFrame(() => {
    if (!isPinned()) return;
    const rect = flow.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const centre = activeIndex(pinProgress(rect.top, rect.height, window.innerHeight), cards.length);
    cards.forEach((card, index) => {
      const distance = index - centre;
      const away = Math.abs(distance);
      card.style.setProperty('--d', distance.toFixed(3));
      card.style.setProperty('--ad', away.toFixed(3));
      card.style.setProperty('--z', String(TOP_LAYER - Math.round(away * 10)));
      card.classList.toggle('is-current', away < ACTIVE_WITHIN);
    });
    current = Math.round(centre);
    dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === current)));
  });

  // Tabbing into a card that is off to the side brings it to the centre.
  cards.forEach((card, index) => card.addEventListener('focusin', () => {
    if (isPinned() && index !== current) goTo(index, 'instant');
  }));
};

export const initFlows = () => {
  for (const flow of document.querySelectorAll('[data-flow]')) initFlow(flow);
};
