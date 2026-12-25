// Hero: while pinned, scrolling slides the portrait aside and brings the introduction in.
import { isPinned, onScrollFrame, pinProgress } from './scroll.js';

const PITCH_VISIBLE_FROM = 0.36; // progress at which the introduction starts to show (see .hero__pitch opacity) and takes clicks

export const initHero = () => {
  const hero = document.querySelector('[data-hero]');
  const pitch = hero?.querySelector('[data-hero-pitch]');
  if (!hero || !pitch) return;
  hero.classList.add('is-scrolly');
  let progress = 0;

  onScrollFrame(() => {
    if (!isPinned()) return;
    const rect = hero.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    progress = pinProgress(rect.top, rect.height, window.innerHeight);
    hero.style.setProperty('--p', progress.toFixed(3));
    hero.classList.toggle('is-pitch', progress >= PITCH_VISIBLE_FROM);
  });

  // Keyboard users reach the introduction's links before scrolling: bring it into view for them.
  pitch.addEventListener('focusin', () => {
    if (!isPinned() || progress >= PITCH_VISIBLE_FROM) return;
    const top = hero.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + hero.offsetHeight - window.innerHeight, behavior: 'instant' });
  });
};
