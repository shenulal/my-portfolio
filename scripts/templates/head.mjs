import { esc, icon, tr } from './html.mjs';

export const SITE = {
  url: 'https://www.shenulal.com/',
  name: 'Shenulal Prasanna Bhaskaran',
  title: 'Shenulal Prasanna Bhaskaran: Chief Technology & Innovation Officer',
  description: 'Shenulal Prasanna Bhaskaran — Chief Technology & Innovation Officer in Dubai. 20+ years in solution architecture, applied AI and agentic systems, IoT, blockchain and cloud-native platforms across the UAE & GCC.',
  card: 'https://www.shenulal.com/assets/img/social-card.jpg',
  calendly: 'https://calendly.com/shenulal-hellopixels/',
  cv: 'assets/Shenulal_Prasanna_Bhaskaran_CV.docx',
  github: 'https://github.com/shenulal',
  linkedin: 'https://www.linkedin.com/in/shenulal',
  emailPersonal: 'shenulal@gmail.com',
  emailOfficial: 'shenulal@hellopixels.com',
  phonePersonal: { label: '+971 56 181 4075', digits: '971561814075' },
  phoneOfficial: { label: '+971 58 973 2454', digits: '971589732454' },
};

const NAV = ['about', 'services', 'experience', 'expertise', 'projects', 'lab', 'contact'];

const personSchema = () => JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE.name,
  jobTitle: 'Chief Technology & Innovation Officer',
  worksFor: { '@type': 'Organization', name: 'HelloPixels' },
  address: { '@type': 'PostalAddress', addressLocality: 'Dubai', addressCountry: 'AE' },
  url: SITE.url,
  image: 'https://www.shenulal.com/assets/img/portrait-600.webp',
  sameAs: [SITE.github, SITE.linkedin],
}).replace(/</g, '\\u003c');

export const head = () => `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(SITE.title)}</title>
<meta name="description" content="${esc(SITE.description)}">
<link rel="canonical" href="${SITE.url}">
<meta name="theme-color" content="#071020">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="profile">
<meta property="og:url" content="${SITE.url}">
<meta property="og:title" content="${esc(SITE.title)}">
<meta property="og:description" content="${esc(SITE.description)}">
<meta property="og:image" content="${SITE.card}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/archivo-latin-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/ibm-plex-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" as="image" href="assets/img/portrait-hero-640.webp" imagesrcset="assets/img/portrait-hero-400.webp 400w, assets/img/portrait-hero-640.webp 640w" imagesizes="(min-width: 40.01em) 23rem, 62vw" fetchpriority="high">
<link rel="stylesheet" href="site.css">
<script type="module" src="js/app.js"></script>
<script type="application/ld+json">${personSchema()}</script>
</head>`;

export const nav = (strings) => `
<a class="skip-link" href="#main" data-i18n="skip">${esc(strings.skip)}</a>
<header class="site-nav" data-nav>
  <a class="site-nav__brand" href="#top" aria-label="${esc(SITE.name)}, back to top">
    <svg class="site-nav__mark" width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 5 28 11 16 17 4 11z" fill="currentColor"/><path d="M4 16l12 6 12-6M4 21l12 6 12-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
    <span class="site-nav__name">${esc(SITE.name)}</span>
  </a>
  <button class="site-nav__toggle" type="button" aria-expanded="false" aria-controls="site-menu" data-menu-toggle>
    ${icon('menu', 22)}<span class="visually-hidden">Menu</span>
  </button>
  <nav class="site-nav__menu" id="site-menu" aria-label="Main navigation">
    <ul>
${NAV.map((key) => `      <li><a href="#${key}" data-i18n="${key}">${esc(strings[key])}</a></li>`).join('\n')}
    </ul>
    <div class="site-nav__actions">
      <button class="lang-switch" type="button" data-lang-toggle aria-label="Switch language to Arabic" lang="ar">عربي</button>
      ${tr(strings, 'getInTouch', 'a', 'class="button button--small" href="#contact"')}
    </div>
  </nav>
</header>`;
