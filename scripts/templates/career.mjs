import { esc, list, tr } from './html.mjs';
import { emblem, stage } from './intro.mjs';
import { flow } from './flow.mjs';

const LAYER_SLUGS = ['experience', 'edge', 'services', 'events', 'data', 'platform'];

export const experience = (strings, site) => `
<section class="section" id="experience" aria-labelledby="experience-heading" data-tilt-zone>
${flow({
  head: tr(strings, 'hExperience', 'h2', 'id="experience-heading" class="depth-text" data-tilt="10"'),
  label: 'Career, most recent first',
  cards: site.experience.map((job) => `<p class="job__period">${esc(job.period)}</p>
        <h3>${esc(job.role)}</h3>
        <p class="job__place">${esc(job.company)}, ${esc(job.location)}</p>
        <ul class="ticks">${job.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`),
})}
</section>`;

export const expertise = (strings, site) => `
<section class="section" id="expertise" aria-labelledby="expertise-heading" data-tilt-zone>
  <header class="section__rail">
    ${tr(strings, 'hExpertise', 'h2', 'id="expertise-heading" class="depth-text" data-tilt="10"')}
    ${emblem(4)}
  </header>
  <div class="section__body">
    <div class="pillars" lang="en">
${list(site.signature, (s) => `      <article class="pillar glass" data-tilt="7">
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.desc)}</p>
        <ul class="plain-tags">${s.tags.map((tag) => `<li>${esc(tag)}</li>`).join('')}</ul>
      </article>`)}
    </div>
    <div class="terminal glass" data-tabs lang="en" dir="ltr">
      <div class="terminal__bar"><span class="terminal__lights" aria-hidden="true"></span><span class="terminal__title">skills</span></div>
      <div class="terminal__tabs" role="tablist" aria-label="Skill areas">
${list(site.skillGroups, (g, i) => `        <button type="button" role="tab" id="skill-tab-${i}" aria-controls="skill-panel-${i}" aria-selected="${i === 0}">${esc(g.name)}</button>`)}
      </div>
${list(site.skillGroups, (g, i) => `      <div class="terminal__panel" role="tabpanel" id="skill-panel-${i}" aria-labelledby="skill-tab-${i}" tabindex="0">
        <p class="terminal__prompt"><span aria-hidden="true">&gt; </span>${esc(g.name)} <span class="terminal__count">${g.items.length} in use</span></p>
        <ul class="terminal__items">${g.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </div>`)}
    </div>
  </div>
</section>`;

export const architecture = (strings, site) => `
<section class="arch" id="architecture" aria-labelledby="arch-heading" data-arch>
  <header class="arch__intro" data-tilt-zone>
    ${tr(strings, 'hArch', 'h2', 'id="arch-heading" class="depth-text" data-tilt="8"')}
    ${tr(strings, 'archSub', 'p')}
  </header>
  <div class="arch__scroller">
    <div class="arch__sticky">
      ${stage('arch', {
        poster: 'stack-exploded', width: 1000, height: 1400, widths: [600, 1000], eager: false,
        sizes: '(min-width: 1000px) 46vw, 90vw',
        label: 'Exploded 3D view of the reference architecture, one platform per layer',
      })}
    </div>
    <ol class="arch__steps" lang="en">
${list(site.archLayers, (layer, i) => `      <li class="arch-step arch-step--${LAYER_SLUGS[i]}" data-layer="${i}">
        <p class="arch-step__index depth-text">${esc(layer.n)}</p>
        <h3>${esc(layer.name)}</h3>
        <ul>${layer.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </li>`)}
      <li class="arch-step arch-step--security" data-layer="security">
        <h3>Security &amp; Compliance</h3>
        <p class="arch-step__note">Applied across every layer</p>
        <ul>${site.archSide.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </li>
    </ol>
  </div>
</section>`;
