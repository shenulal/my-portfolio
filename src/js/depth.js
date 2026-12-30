// Depth effects that do not need WebGL: pointer tilt on headings and cards, and the 3D technology ring.
const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** Maps a pointer position inside a box to a tilt, strongest at the edges. */
export const tiltFor = (rect, clientX, clientY, maxDegrees) => {
  const clamp = (value) => Math.min(1, Math.max(-1, value));
  const x = clamp(((clientX - rect.left) / rect.width) * 2 - 1);
  const y = clamp(((clientY - rect.top) / rect.height) * 2 - 1);
  return { rotateX: -y * maxDegrees, rotateY: x * maxDegrees };
};

const initTilt = () => {
  for (const target of document.querySelectorAll('[data-tilt]')) {
    const zone = target.closest('[data-tilt-zone]') ?? target;
    const maxDegrees = Number(target.dataset.tilt) || 6;
    let frame = 0;

    zone.addEventListener('pointermove', (event) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const { rotateX, rotateY } = tiltFor(zone.getBoundingClientRect(), event.clientX, event.clientY, maxDegrees);
        target.classList.add('is-tilting');
        target.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
        target.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
      });
    });
    zone.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      frame = 0;
      target.classList.remove('is-tilting');
      target.style.removeProperty('--tilt-x');
      target.style.removeProperty('--tilt-y');
    });
  }
};

const initTechRing = () => {
  const ring = document.querySelector('[data-tech-ring]');
  if (!ring) return;
  const tiles = [...ring.querySelectorAll('li')];
  // the stylesheet spaces the tiles, sizes the ring and paces the spin from this count
  ring.style.setProperty('--n', String(tiles.length));
  tiles.forEach((tile, index) => tile.style.setProperty('--i', String(index)));
  ring.classList.add('is-3d');

  // Motion that runs on its own must be stoppable without a mouse: the ring takes keyboard focus (which pauses it,
  // as hovering does) and a tap, click, Space or Enter stops or restarts it.
  ring.tabIndex = 0;
  ring.setAttribute('role', 'group');
  ring.setAttribute('aria-labelledby', 'stack-heading');
  const togglePause = () => ring.classList.toggle('is-paused');
  ring.addEventListener('click', togglePause);
  ring.addEventListener('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    togglePause();
  });
};

export const initDepth = () => {
  if (window.matchMedia(REDUCED_MOTION).matches) return;
  initTechRing();
  if (window.matchMedia(FINE_POINTER).matches) initTilt();
};
