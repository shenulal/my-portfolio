// Star field behind the page: drawn once per size, so it costs nothing while scrolling.
const STARS_PER_MEGAPIXEL = 190;
const BRIGHT_SHARE = 0.12;
const MAX_PIXEL_RATIO = 2;
const HEIGHT_REDRAW_STEP = 150; // px; smaller height changes are mobile address bars sliding in and out
const TINTS = ['#ffffff', '#cfd6ff', '#a78bfa', '#7fdcff'];

/** Small deterministic generator, so the sky is the same on every visit and in every test. */
export const createRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

export const starCount = (width, height) => Math.round((width * height) / 1e6 * STARS_PER_MEGAPIXEL);

const draw = (canvas) => {
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const { innerWidth: width, innerHeight: height } = window;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const random = createRandom(20261225);
  for (let i = 0; i < starCount(width, height); i += 1) {
    const isBright = random() < BRIGHT_SHARE;
    context.globalAlpha = isBright ? 0.9 : 0.25 + random() * 0.4;
    context.fillStyle = TINTS[Math.floor(random() * TINTS.length)];
    context.beginPath();
    context.arc(random() * width, random() * height, isBright ? 1.1 + random() * 0.6 : 0.5 + random() * 0.5, 0, Math.PI * 2);
    context.fill();
  }
};

/** A new width always redraws; a new height only when it is a real resize, or the stars would stretch. */
export const needsRedraw = (drawn, next) =>
  next.width !== drawn.width || Math.abs(next.height - drawn.height) > HEIGHT_REDRAW_STEP;

export const initStars = () => {
  const canvas = document.createElement('canvas');
  canvas.className = 'stars';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  draw(canvas);
  let drawn = { width: window.innerWidth, height: window.innerHeight };
  window.addEventListener('resize', () => {
    if (!needsRedraw(drawn, { width: window.innerWidth, height: window.innerHeight })) return;
    drawn = { width: window.innerWidth, height: window.innerHeight };
    draw(canvas);
  });
};
