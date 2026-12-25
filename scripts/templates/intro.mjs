import { esc, icon, list, tr } from './html.mjs';
import { SITE } from './head.mjs';

// Grouped by discipline so the ring reads as segments of one practice.
const TECH_GROUPS = [
  { slug: 'languages', label: 'Languages and runtimes', items: [['.NET', 'dotnet'], ['Python', 'python'], ['TypeScript', 'typescript'], ['Go', 'go'], ['Node.js', 'nodejs']] },
  { slug: 'frontend', label: 'Frontend', items: [['React', 'react']] },
  { slug: 'apis', label: 'APIs', items: [['FastAPI', 'fastapi'], ['GraphQL', 'graphql']] },
  { slug: 'cloud', label: 'Cloud and platform', items: [['Docker', 'docker'], ['Kubernetes', 'kubernetes'], ['Terraform', 'terraform'], ['AWS', 'aws'], ['Azure', 'azure'], ['Google Cloud', 'google-cloud']] },
  { slug: 'data', label: 'Data and AI', items: [['PostgreSQL', 'postgresql'], ['TensorFlow', 'tensorflow'], ['PyTorch', 'pytorch']] },
  { slug: 'web3', label: 'Web3', items: [['Solidity', 'solidity']] },
];

/** One layer of the model on its own; only shown when the live scene is running. */
export const emblem = (layer) => `<div class="stage stage--emblem" data-stage="emblem" data-emblem-layer="${layer}" aria-hidden="true"></div>`;

/** Slot that shows a Blender still first and hosts the live WebGL canvas once it is ready. */
export const stage = (name, { poster, width, height, widths, sizes, eager, label }) => `
<div class="stage stage--${name}" data-stage="${name}" role="img" aria-label="${esc(label)}">
  <img class="stage__poster" src="assets/img/${poster}-${widths[0]}.webp"
    srcset="${widths.map((w) => `assets/img/${poster}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}"
    width="${width}" height="${height}" alt="" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async">
</div>`;

export const hero = (strings, site) => `
<section class="hero" id="top" aria-labelledby="hero-name" data-tilt-zone>
  <div class="hero__copy">
    <p class="hero__status">
      <img src="assets/img/portrait-160.webp" width="44" height="44" alt="" loading="eager" decoding="async">
      ${tr(strings, 'badge')}
    </p>
    <h1 class="hero__name depth-text" id="hero-name" data-tilt="9" lang="en"><span>Shenulal</span> <span>Prasanna</span> <span>Bhaskaran</span></h1>
    ${tr(strings, 'title', 'p', 'class="hero__role"')}
    ${tr(strings, 'intro', 'p', 'class="hero__intro"')}
    <div class="hero__actions">
      <a class="button" href="${SITE.calendly}" target="_blank" rel="noopener">${icon('calendar')}${tr(strings, 'bookCall')}</a>
      <a class="button button--ghost" href="#projects">${tr(strings, 'viewProjects')}</a>
      <a class="text-link" href="${SITE.cv}" download>${icon('download')}${tr(strings, 'cv')}</a>
    </div>
  </div>
  <div class="hero__model">
    ${stage('hero', {
      poster: 'stack-hero', width: 1200, height: 1200, widths: [720, 1200], eager: true,
      sizes: '(min-width: 1000px) 52vw, 92vw',
      label: 'Interactive 3D model of a six-layer enterprise reference architecture, wrapped by a security ring',
    })}
    <p class="hero__hint" data-stage-hint hidden>${icon('rotate', 16)}${tr(strings, 'dragHint')}</p>
  </div>
  <dl class="title-block" lang="en">
${list(site.stats, (s) => `    <div><dt>${esc(s.l)}</dt><dd class="depth-text">${esc(s.n)}</dd></div>`)}
  </dl>
</section>`;

const techTiles = () => TECH_GROUPS.flatMap((group) => group.items.map(([name, file]) =>
  `      <li><div class="tech-tile tech-tile--${group.slug}">
        <img src="assets/logos/${file}.svg" width="40" height="40" alt="" loading="lazy" decoding="async">
        <span class="tech-tile__name">${esc(name)}</span>
        <span class="tech-tile__group">${esc(group.label)}</span>
      </div></li>`)).join('\n');

export const stack = (strings) => `
<section class="stack-strip" aria-labelledby="stack-heading">
  <h2 class="stack-strip__heading" id="stack-heading">My technology stack, built and shipped in production</h2>
  <div class="tech-ring" data-tech-ring>
    <ul class="tech-ring__track" lang="en">
${techTiles()}
    </ul>
  </div>
  <button class="button button--ghost button--small tech-ring__pause" type="button" data-ring-pause aria-pressed="false" hidden>${tr(strings, 'ringPause')}</button>
</section>`;

export const about = (strings, site) => `
<section class="section" id="about" aria-labelledby="about-heading" data-tilt-zone>
  <header class="section__rail">
    ${tr(strings, 'hAbout', 'h2', 'id="about-heading" class="depth-text" data-tilt="10"')}
  </header>
  <div class="section__body">
    <div class="about">
      <img class="about__portrait" data-tilt="8" src="assets/img/portrait-600.webp" srcset="assets/img/portrait-320.webp 320w, assets/img/portrait-600.webp 600w"
        sizes="(min-width: 800px) 260px, 60vw" width="600" height="600" alt="Portrait of Shenulal Prasanna Bhaskaran" loading="lazy" decoding="async">
      <p class="about__summary" lang="en">${esc(site.summary)}</p>
    </div>
    <dl class="ledger ledger--two" lang="en">
${list(site.competencies, (c) => `      <div><dt>${esc(c.title)}</dt><dd>${esc(c.desc)}</dd></div>`)}
    </dl>
  </div>
</section>`;

export const services = (strings, site) => `
<section class="section" id="services" aria-labelledby="services-heading" data-tilt-zone>
  <header class="section__rail">
    ${tr(strings, 'hServices', 'h2', 'id="services-heading" class="depth-text" data-tilt="10"')}
    ${tr(strings, 'servicesSub', 'p')}
    ${emblem(2)}
  </header>
  <div class="section__body">
    <ul class="offers" lang="en">
${list(site.services, (s) => `      <li class="offer" data-tilt="3">
        <h3>${esc(s.title)}</h3>
        <div class="offer__detail">
          <p>${esc(s.desc)}</p>
          <ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        </div>
        <button class="button button--ghost button--small" type="button" data-discuss="${esc(s.title)}">${tr(strings, 'discuss')}</button>
      </li>`)}
    </ul>
    <div class="sectors">
      ${tr(strings, 'sectors', 'h3')}
      <ul class="sector-deck" lang="en">${site.sectors.map((s) => `<li><span class="sector-tile">${esc(s.name)}</span></li>`).join('')}</ul>
    </div>
  </div>
</section>`;
