// Shared helpers for sections that are pinned while the page scrolls past them.
// Must match the media query that switches the pinned layouts on in 07-space.css.
export const PIN_QUERY = '(min-width: 62.5em) and (min-height: 38em) and (prefers-reduced-motion: no-preference)';

export const clamp01 = (value) => Math.min(1, Math.max(0, value));

/** How far the viewport has travelled through a pinned section: 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom. */
export const pinProgress = (rectTop, sectionHeight, viewportHeight) => {
  const travel = sectionHeight - viewportHeight;
  return travel <= 0 ? 0 : clamp01(-rectTop / travel);
};

const listeners = new Set();
let frame = 0;

const run = () => {
  frame = 0;
  for (const listener of listeners) listener();
};

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(run);
};

let pinQuery = null;

/** True while the pinned, scroll-driven layouts are showing. Read it each time: it changes with window size. */
export const isPinned = () => {
  if (!pinQuery) {
    pinQuery = window.matchMedia(PIN_QUERY);
    pinQuery.addEventListener('change', schedule);
  }
  return pinQuery.matches;
};

/** Calls back at most once per frame while the page scrolls or resizes, and once straight away. */
export const onScrollFrame = (listener) => {
  if (listeners.size === 0) {
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  }
  listeners.add(listener);
  schedule();
};
