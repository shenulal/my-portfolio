// Pointer, keyboard and scroll bindings for the scene.
import { SECURITY_FOCUS } from './rig.js';

const DRAG_SENSITIVITY = 0.008;
const KEY_STEP = 0.35;
const FLING_WINDOW_MS = 80; // a release later than this after the last movement is a stop, not a throw
const WIDE_LAYOUT = '(min-width: 62.5em)';
// Where a step becomes current: mid-viewport beside the pinned model on wide screens,
// lower down on narrow ones, where the model is pinned above the text.
const STEP_LINE_WIDE = '-50% 0px -50% 0px';
const STEP_LINE_NARROW = '-72% 0px -28% 0px';

/** Pointer drag and arrow keys turn the model on the hero stage. */
export const bindRotation = (stageEl, rig) => {
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0;
  let dragging = false;

  stageEl.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragging = true;
    lastX = event.clientX;
    lastTime = event.timeStamp;
    velocity = 0;
    stageEl.setPointerCapture(event.pointerId);
    stageEl.classList.add('is-dragging');
  });
  stageEl.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = (event.clientX - lastX) * DRAG_SENSITIVITY;
    const elapsed = Math.max(event.timeStamp - lastTime, 1) / 1000;
    velocity = delta / elapsed;
    lastX = event.clientX;
    lastTime = event.timeStamp;
    rig.nudge(delta);
  });
  const release = (event) => {
    if (!dragging) return;
    dragging = false;
    stageEl.classList.remove('is-dragging');
    rig.fling(event.timeStamp - lastTime > FLING_WINDOW_MS ? 0 : velocity);
  };
  stageEl.addEventListener('pointerup', release);
  stageEl.addEventListener('pointercancel', release);
  // Focusable only now that the keys do something.
  stageEl.tabIndex = 0;
  stageEl.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight');
  stageEl.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') rig.nudge(-KEY_STEP);
    else if (event.key === 'ArrowRight') rig.nudge(KEY_STEP);
  });
};

/** Highlights the layer whose text is crossing the reading line. */
export const bindArchitectureSteps = (section, rig) => {
  const steps = [...section.querySelectorAll('[data-layer]')];
  if (steps.length === 0) return;
  section.classList.add('is-enhanced');
  const wide = window.matchMedia(WIDE_LAYOUT);
  let observer = null;

  const observe = () => {
    observer?.disconnect();
    const visible = new Set();
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      const active = steps.find((step) => visible.has(step)) ?? null;
      for (const step of steps) step.classList.toggle('is-active', step === active);
      if (!active) rig.setFocus(-1);
      else rig.setFocus(active.dataset.layer === 'security' ? SECURITY_FOCUS : Number(active.dataset.layer));
    }, { rootMargin: wide.matches ? STEP_LINE_WIDE : STEP_LINE_NARROW });
    for (const step of steps) observer.observe(step);
  };

  observe();
  wide.addEventListener('change', observe);
};
