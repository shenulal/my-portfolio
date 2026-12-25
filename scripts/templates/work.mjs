import { esc, icon, list, tr } from './html.mjs';
import { SITE } from './head.mjs';
import { emblem } from './intro.mjs';
import { layerStack } from './layers.mjs';

export const projects = (strings, site) => `
<section class="section" id="projects" aria-labelledby="projects-heading" data-tilt-zone>
  <header class="section__rail">
    ${tr(strings, 'hProjects', 'h2', 'id="projects-heading" class="depth-text" data-tilt="10"')}
    ${emblem(0)}
  </header>
  <div class="section__body">
    <ul class="projects" lang="en">
${list(site.projects, (p) => `      <li>
        <a class="project" data-tilt="6" href="${esc(p.url)}" target="_blank" rel="noopener">
          <span class="project__kind">${esc(p.badge)}</span>
          <h3>${esc(p.name)}${icon('external', 20)}</h3>
          <p>${esc(p.desc)}</p>
          <span class="project__stack">${p.stack.map(esc).join(', ')}</span>
          ${layerStack(p.stack, site)}
        </a>
      </li>`)}
    </ul>
    <div class="cases" aria-labelledby="cases-heading">
      <header class="cases__header">
        ${tr(strings, 'hCases', 'h3', 'id="cases-heading"')}
        ${tr(strings, 'casesSub', 'p')}
      </header>
${list(site.cases, (c) => `      <article class="case" lang="en">
        <h4><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a> <span>${esc(c.tag)}</span></h4>
        <dl>
          <div><dt data-i18n="challenge">${esc(strings.challenge)}</dt><dd>${esc(c.challenge)}</dd></div>
          <div><dt data-i18n="approach">${esc(strings.approach)}</dt><dd>${esc(c.approach)}</dd></div>
          <div><dt data-i18n="result">${esc(strings.result)}</dt><dd>${esc(c.result)}</dd></div>
        </dl>
      </article>`)}
    </div>
  </div>
</section>`;

export const lab = (strings, site) => `
<section class="section" id="lab" aria-labelledby="lab-heading" data-tilt-zone>
  <header class="section__rail">
    ${tr(strings, 'hLab', 'h2', 'id="lab-heading" class="depth-text" data-tilt="10"')}
    ${tr(strings, 'labSub', 'p')}
    ${emblem(3)}
  </header>
  <div class="section__body">
    <div class="pillars pillars--lab" lang="en">
${list(site.lab, (item) => `      <article class="pillar" data-tilt="7">
        <p class="pillar__status"><span class="pulse" aria-hidden="true"></span>${tr(strings, 'inRD')}</p>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.desc)}</p>
        <ul class="plain-tags">${item.tags.map((tag) => `<li>${esc(tag)}</li>`).join('')}</ul>
      </article>`)}
    </div>
  </div>
</section>`;

const wa = (phone) => `https://wa.me/${phone.digits}`;

const phoneRow = (phone, note) => `      <li>
        ${icon('phone')}
        <span><a href="tel:+${phone.digits}" dir="ltr">${phone.label}</a> <small>${note}</small></span>
        <a class="contact-list__extra" href="${wa(phone)}" target="_blank" rel="noopener">WhatsApp</a>
      </li>`;

export const contact = (strings) => `
<section class="contact" id="contact" aria-labelledby="contact-heading" data-tilt-zone>
  <div class="contact__lead">
    ${emblem(1)}
    ${tr(strings, 'contactH', 'h2', 'id="contact-heading" class="depth-text" data-tilt="8"')}
    ${tr(strings, 'contactP', 'p')}
    <ul class="contact-list">
      <li>${icon('mail')}<span><a href="mailto:${SITE.emailPersonal}">${SITE.emailPersonal}</a></span></li>
      <li>${icon('mail')}<span><a href="mailto:${SITE.emailOfficial}">${SITE.emailOfficial}</a> <small>Official email</small></span></li>
${phoneRow(SITE.phonePersonal, 'Personal')}
${phoneRow(SITE.phoneOfficial, 'Official')}
      <li>${icon('calendar')}<span><a href="${SITE.calendly}" target="_blank" rel="noopener" data-i18n="bookCall">${esc(strings.bookCall)}</a></span></li>
      <li>${icon('github')}<span><a href="${SITE.github}" target="_blank" rel="noopener">github.com/shenulal</a></span></li>
      <li>${icon('linkedin')}<span><a href="${SITE.linkedin}" target="_blank" rel="noopener">linkedin.com/in/shenulal</a></span></li>
      <li>${icon('pin')}<span>Dubai, United Arab Emirates</span></li>
    </ul>
  </div>
  <form class="contact-form" data-contact-form novalidate>
    <label for="cf-name" data-i18n="yourName">${esc(strings.yourName)}</label>
    <input id="cf-name" name="name" type="text" autocomplete="name" maxlength="120" required>
    <label for="cf-email" data-i18n="yourEmail">${esc(strings.yourEmail)}</label>
    <input id="cf-email" name="email" type="email" autocomplete="email" maxlength="200" required>
    <label for="cf-message" data-i18n="message">${esc(strings.message)}</label>
    <textarea id="cf-message" name="message" rows="6" maxlength="4000" required></textarea>
    <p class="contact-form__error" data-form-error role="alert" hidden></p>
    <button class="button" type="submit">${icon('mail')}${tr(strings, 'send')}</button>
    <p class="contact-form__note">${tr(strings, 'mailNote')}${tr(strings, 'reply')}</p>
  </form>
</section>`;

export const footer = (strings) => `
<footer class="site-footer">
  <p>© 2026 ${SITE.name}</p>
  <p>Dubai, UAE</p>
  <a class="text-link" href="#top">Back to top</a>
</footer>
<a class="whatsapp" href="${wa(SITE.phoneOfficial)}" target="_blank" rel="noopener" data-i18n-aria="waFloat" aria-label="${esc(strings.waFloat)}">
  ${icon('chat', 22)}<span data-i18n="waFloat">${esc(strings.waFloat)}</span>
</a>`;
