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
  [...ring.querySelectorAll('li')].forEach((tile, index) => tile.style.setProperty('--i', String(index)));
  ring.classList.add('is-3d');

  // Motion that runs on its own needs a way to stop it from the keyboard or a touch screen.
  const pause = document.querySelector('[data-ring-pause]');
  if (!pause) return;
  pause.hidden = false;
  pause.addEventListener('click', () => {
    const isPaused = ring.classList.toggle('is-paused');
    pause.setAttribute('aria-pressed', String(isPaused));
  });
};

export const initDepth = () => {
  if (window.matchMedia(REDUCED_MOTION).matches) return;
  initTechRing();
  if (window.matchMedia(FINE_POINTER).matches) initTilt();
};
