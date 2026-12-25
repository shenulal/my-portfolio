// Card carousels: a pinned section whose cards swing past in 3D as the page scrolls.
import { isPinned, onScrollFrame, pinProgress, requestScrollFrame } from './scroll.js';

const ACTIVE_WITHIN = 0.5; // a card is "the current one" within half a step of centre
const TOP_LAYER = 100;

/** Fractional index of the card at centre stage for a given scroll progress. */
export const activeIndex = (progress, count) => progress * Math.max(count - 1, 0);

/** Page offset that puts card `index` at centre stage, for a pin `pinHeight` tall that sticks `pinTop` below the top of the screen. */
export const offsetForCard = (index, count, sectionTop, sectionHeight, pinHeight, pinTop = 0) =>
  sectionTop - pinTop + (count > 1 ? index / (count - 1) : 0) * (sectionHeight - pinHeight);

/** Where the pin sticks: centred on the screen, but never under the navigation bar. */
export const pinTopFor = (viewportHeight, pinHeight, minTop) => Math.max(minTop, Math.round((viewportHeight - pinHeight) / 2));

/** Height the track needs: its tallest card, or nothing when there are no cards yet. */
export const tallest = (heights) => heights.reduce((max, height) => Math.max(max, height), 0);

const NAV_GAP = 8; // px between the navigation bar and a pinned carousel on short screens
const navBottom = () => (document.querySelector('.site-nav')?.offsetHeight ?? 0) + NAV_GAP;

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
  const pin = flow.querySelector('.flow__pin');
  const dotsHost = flow.querySelector('[data-flow-dots]');
  if (cards.length < 2 || !pin || !dotsHost) return;
  flow.style.setProperty('--n', String(cards.length));
  flow.classList.add('is-flow');
  let current = -1;
  let pinTop = 0;
  let pinHeight = 0;

  const goTo = (index, behavior) => {
    const top = flow.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: offsetForCard(index, cards.length, top, flow.offsetHeight, pinHeight, pinTop), behavior });
  };
  const dots = createDots(dotsHost, cards, goTo);

  // The pin is only as tall as its heading, its tallest card and the dots, and sticks in the middle of the screen,
  // so no empty screen is left before or after the carousel.
  const fitPin = () => {
    flow.style.setProperty('--card-h', `${tallest(cards.map((card) => card.scrollHeight + 2))}px`);
    pinHeight = pin.offsetHeight;
    pinTop = pinTopFor(window.innerHeight, pinHeight, navBottom());
    flow.style.setProperty('--pin-top', `${pinTop}px`);
    requestScrollFrame(); // the cards are placed from these measurements
  };
  fitPin();
  // measured on the next frame: fitting changes the flow's own height, which must not feed back into this observer
  new ResizeObserver(() => requestAnimationFrame(fitPin)).observe(flow);
  document.fonts?.ready.then(fitPin); // a late font swap changes the card heights without resizing the flow

  onScrollFrame(() => {
    if (!isPinned()) return;
    const rect = flow.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const centre = activeIndex(pinProgress(rect.top, rect.height, pinHeight, pinTop), cards.length);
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
