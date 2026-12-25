import { flow } from './flow.mjs';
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

const CHIP_ICONS = ['layers', 'spark', 'signal', 'cloud'];

export const hero = (strings, site) => `
<section class="hero" id="top" aria-labelledby="hero-name" data-hero>
  <div class="hero__pin">
    <div class="hero__scene">
      <div class="hero__floor" aria-hidden="true"></div>
      <h1 class="hero__name" id="hero-name" lang="en"><span>Shenulal</span> <span>Prasanna Bhaskaran</span></h1>
      <img class="hero__portrait" src="assets/img/portrait-hero-640.webp" srcset="assets/img/portrait-hero-400.webp 400w, assets/img/portrait-hero-640.webp 640w"
        sizes="(min-width: 40.01em) 23rem, 62vw" width="640" height="1053" alt="Portrait of Shenulal Prasanna Bhaskaran" loading="eager" fetchpriority="high" decoding="async">
      <ul class="hero__chips" lang="en" aria-label="Focus areas">
${list(site.heroChips, (chip, i) => `        <li>${icon(CHIP_ICONS[i % CHIP_ICONS.length], 16)}${esc(chip)}</li>`)}
      </ul>
    </div>
    <div class="hero__pitch" data-hero-pitch>
      ${tr(strings, 'badge', 'p', 'class="hero__status"')}
      ${tr(strings, 'title', 'p', 'class="hero__role"')}
      ${tr(strings, 'intro', 'p', 'class="hero__intro"')}
      <div class="hero__actions">
        <a class="button" href="${SITE.calendly}" target="_blank" rel="noopener">${icon('calendar')}${tr(strings, 'bookCall')}</a>
        <a class="button button--ghost" href="#projects">${tr(strings, 'viewProjects')}</a>
        <a class="text-link" href="${SITE.cv}" download>${icon('download')}${tr(strings, 'cv')}</a>
      </div>
    </div>
    ${tr(strings, 'scrollCue', 'p', 'class="hero__cue" aria-hidden="true"')}
  </div>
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
      <div class="about__model">
        ${stage('hero', {
          poster: 'stack-hero', width: 1200, height: 1200, widths: [720, 1200], eager: false,
          sizes: '(min-width: 1000px) 44vw, 92vw',
          label: 'Interactive 3D model of a six-layer enterprise reference architecture, wrapped by a security ring',
        })}
        <p class="hero__hint" data-stage-hint hidden>${icon('rotate', 16)}${tr(strings, 'dragHint')}</p>
      </div>
      <p class="about__summary glass" lang="en">${esc(site.summary)}</p>
    </div>
    <dl class="stat-tiles" lang="en">
${list(site.stats, (s) => `      <div class="glass"><dd>${esc(s.n)}</dd><dt>${esc(s.l)}</dt></div>`)}
    </dl>
    <dl class="ledger ledger--two" lang="en">
${list(site.competencies, (c) => `      <div><dt>${esc(c.title)}</dt><dd>${esc(c.desc)}</dd></div>`)}
    </dl>
  </div>
</section>`;

export const services = (strings, site) => `
<section class="section" id="services" aria-labelledby="services-heading" data-tilt-zone>
${flow({
  head: `${tr(strings, 'hServices', 'h2', 'id="services-heading" class="depth-text" data-tilt="10"')}
      ${tr(strings, 'servicesSub', 'p')}`,
  label: 'Engagement models',
  cards: site.services.map((s) => `<h3>${esc(s.title)}</h3>
        <p>${esc(s.desc)}</p>
        <ul class="ticks">${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        <button class="button button--ghost button--small" type="button" data-discuss="${esc(s.title)}">${tr(strings, 'discuss')}</button>`),
})}
  <div class="section__body">
    <div class="sectors">
      ${tr(strings, 'sectors', 'h3')}
      <ul class="sector-deck" lang="en">${site.sectors.map((s) => `<li><span class="sector-tile">${esc(s.name)}</span></li>`).join('')}</ul>
    </div>
  </div>
</section>`;
