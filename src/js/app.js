import { initI18n } from './i18n.js';
import { initNav } from './nav.js';
import { initContact } from './contact.js';
import { initDepth } from './depth.js';
import { initFlows } from './flow.js';
import { initHero } from './hero.js';
import { initStars } from './stars.js';
import { initTabs } from './tabs.js';

const ANALYTICS_HOSTS = ['vercel.app', 'shenulal.com'];
const MODEL_URL = 'assets/3d/stack.glb';

const loadAnalytics = () => {
  const host = window.location.hostname;
  if (!ANALYTICS_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) return;
  const script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  document.head.append(script);
};

const supportsWebGL = () => {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2')); // three.js no longer runs on WebGL 1
  } catch {
    return false;
  }
};

/** The stills stay in place for reduced motion, data saver and browsers without WebGL. */
const shouldRunScene = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !navigator.connection?.saveData &&
  supportsWebGL();

const startScene = async () => {
  try {
    const { mountScene } = await import('./scene/index.js');
    await mountScene({ modelUrl: MODEL_URL });
  } catch (error) {
    // The Blender stills remain visible, so the page is still complete.
    document.documentElement.classList.remove('has-scene');
    console.warn('3D scene unavailable, showing the still images instead.', error);
  }
};

const whenIdle = (task) => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(task, { timeout: 2500 });
  else window.setTimeout(task, 600);
};

const { getLang } = initI18n();
initNav();
initContact(getLang);
initDepth();
initStars();
initHero();
initFlows();
initTabs();
loadAnalytics();
if (shouldRunScene()) {
  // Set straight away, not when the scene loads: the per-section 3D slots take their space before the page settles,
  // so links to a section land in the right place.
  document.documentElement.classList.add('has-scene');
  if (document.readyState === 'complete') whenIdle(startScene);
  else window.addEventListener('load', () => whenIdle(startScene), { once: true });
}
