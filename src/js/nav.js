// Navigation: background once the page has scrolled, mobile menu, current-section marker.
const SCROLL_SENTINEL_HEIGHT = 32;

const watchScrolled = (nav) => {
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  Object.assign(sentinel.style, { position: 'absolute', top: '0', left: '0', width: '1px', height: `${SCROLL_SENTINEL_HEIGHT}px`, pointerEvents: 'none' });
  document.body.prepend(sentinel);
  new IntersectionObserver(([entry]) => nav.classList.toggle('is-scrolled', !entry.isIntersecting)).observe(sentinel);
};

const initMenu = (nav) => {
  const toggle = nav.querySelector('[data-menu-toggle]');
  if (!toggle) return;
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
};

const markCurrentSection = (nav) => {
  const links = new Map();
  for (const link of nav.querySelectorAll('ul a[href^="#"]')) {
    const section = document.getElementById(link.getAttribute('href').slice(1));
    if (section) links.set(section, link);
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links.values()) link.removeAttribute('aria-current');
      links.get(entry.target)?.setAttribute('aria-current', 'true'); // the hero has no link, so nothing is marked there
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const section of links.keys()) observer.observe(section);
  const hero = document.getElementById('top');
  if (hero) observer.observe(hero);
};

export const initNav = () => {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  watchScrolled(nav);
  initMenu(nav);
  markCurrentSection(nav);
};
