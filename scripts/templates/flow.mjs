import { esc } from './html.mjs';

// A row of cards. As plain HTML it is a list; src/js/flow.js turns it into a pinned 3D carousel driven by scrolling.
export const flow = ({ head, label, cards, lang = 'en' }) => `  <div class="flow" data-flow>
    <div class="flow__pin">
      <header class="section__rail">
      ${head}
      </header>
      <ol class="flow__track" aria-label="${esc(label)}" lang="${esc(lang)}">
${cards.map((card) => `        <li class="flow__card glass">
        ${card}
        </li>`).join('\n')}
      </ol>
      <div class="flow__dots" role="group" aria-label="Choose a card" data-flow-dots></div>
    </div>
  </div>`;
