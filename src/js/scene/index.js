// Live WebGL view of the architecture stack. One canvas moves between the stages on the page
// (hero, reference architecture, and a single-layer emblem in each section).
import {
  ACESFilmicToneMapping, DirectionalLight, HemisphereLight, PerspectiveCamera, PMREMGenerator,
  Scene, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadStack } from './model.js';
import { createRig } from './rig.js';
import { createLabels, readLabelTexts } from './labels.js';
import { bindArchitectureSteps, bindRotation } from './interaction.js';

const MAX_PIXEL_RATIO = 2;
const MAX_PIXEL_RATIO_SMALL = 1.5;
const SMALL_SCREEN = 768;
const MAX_FRAME_SECONDS = 0.05;
const EMBLEM_SNAPSHOT = { width: 640, height: 480 };
const VISIBILITY_STEPS = [0, 0.25, 0.5, 0.75, 1];

const createRenderer = () => {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  return renderer;
};

/** Reflections come from a generated studio room; it lives on the GPU, so a restored context needs a new one. */
const applyEnvironment = (renderer, scene) => {
  const pmrem = new PMREMGenerator(renderer);
  scene.environment?.dispose();
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();
};

const createWorld = (renderer, stack) => {
  const scene = new Scene();
  applyEnvironment(renderer, scene);

  const key = new DirectionalLight(0xdcecff, 1.6);
  key.position.set(-6, 9, 7);
  const rim = new DirectionalLight(0x40c0ff, 1.1);
  rim.position.set(7, 5, -6);
  const fill = new DirectionalLight(0xffbd6b, 0.7);
  fill.position.set(6, 0.5, 8);
  scene.add(stack.root, key, rim, fill, new HemisphereLight(0x9fd0ff, 0x05080f, 0.22));
  return scene;
};

const modeOf = (stageEl) => {
  const kind = stageEl.dataset.stage;
  if (kind === 'hero') return ['hero'];
  if (kind === 'emblem') return ['emblem', Number(stageEl.dataset.emblemLayer)];
  return ['architecture'];
};

/** Emblem stages have no Blender still, so draw one frame of each for the times the canvas is elsewhere. */
const snapshotEmblems = (stages, { renderer, scene, camera, rig }) => {
  const { width, height } = EMBLEM_SNAPSHOT;
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  for (const stageEl of stages.filter((el) => el.dataset.stage === 'emblem')) {
    rig.setMode(...modeOf(stageEl));
    rig.snap(width / height);
    rig.update(0, width / height);
    renderer.render(scene, camera);
    const still = new Image(width, height);
    still.className = 'stage__poster';
    still.alt = '';
    still.src = renderer.domElement.toDataURL('image/webp', 0.86);
    stageEl.append(still);
  }
};

const nearestToCentre = (stages) => {
  const middle = window.innerHeight / 2;
  let best = null;
  let bestDistance = Infinity;
  for (const stageEl of stages) {
    const rect = stageEl.getBoundingClientRect();
    const distance = Math.abs((rect.top + rect.bottom) / 2 - middle);
    if (distance < bestDistance) {
      best = stageEl;
      bestDistance = distance;
    }
  }
  return best;
};

export const mountScene = async ({ modelUrl }) => {
  const stack = await loadStack(modelUrl);
  const renderer = createRenderer();
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const camera = new PerspectiveCamera(30, 1, 0.5, 80);
  const scene = createWorld(renderer, stack);
  const rig = createRig(stack, camera);

  const stages = [...document.querySelectorAll('[data-stage]')];
  if (stages.length === 0) return;
  snapshotEmblems(stages, { renderer, scene, camera, rig });

  const archSection = document.querySelector('[data-arch]');
  const labels = archSection ? createLabels(stack, camera, readLabelTexts(archSection)) : null;

  const visibleStages = new Set();
  let active = null;
  let frame = 0;
  let lastTime = 0;
  let isContextLost = false;

  const resize = () => {
    if (!active) return;
    const { clientWidth: width, clientHeight: height } = active;
    if (width === 0 || height === 0) return;
    const cap = window.innerWidth < SMALL_SCREEN ? MAX_PIXEL_RATIO_SMALL : MAX_PIXEL_RATIO;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, cap));
    renderer.setSize(width, height, false);
  };

  const render = (time) => {
    frame = requestAnimationFrame(render);
    const dt = Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = time;
    rig.update(dt, canvas.width / Math.max(canvas.height, 1));
    renderer.render(scene, camera);
    labels?.update(rig.view(), active.clientWidth, active.clientHeight);
    if (!active.classList.contains('is-live')) active.classList.add('is-live');
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const start = () => {
    if (frame || !active || document.hidden || isContextLost) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(render);
  };

  const activate = (stageEl) => {
    if (stageEl === active) return;
    stop();
    active?.classList.remove('is-live');
    active = stageEl;
    if (!active) return;
    active.append(canvas);
    if (labels) active.append(labels.host);
    rig.setMode(...modeOf(active));
    resize();
    rig.snap(canvas.width / Math.max(canvas.height, 1));
    start();
  };

  const resizeObserver = new ResizeObserver(resize);
  const stageObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleStages.add(entry.target);
      else visibleStages.delete(entry.target);
    }
    activate(nearestToCentre(visibleStages));
  }, { threshold: VISIBILITY_STEPS });
  for (const stageEl of stages) {
    resizeObserver.observe(stageEl);
    stageObserver.observe(stageEl);
  }

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    isContextLost = true;
    stop();
    active?.classList.remove('is-live'); // the still shows again
  });
  canvas.addEventListener('webglcontextrestored', () => {
    isContextLost = false;
    applyEnvironment(renderer, scene);
    start();
  });

  const heroStage = stages.find((stageEl) => stageEl.dataset.stage === 'hero');
  if (heroStage) {
    bindRotation(heroStage, rig);
    const hint = document.querySelector('[data-stage-hint]');
    if (hint) hint.hidden = false;
  }
  if (archSection) bindArchitectureSteps(archSection, rig);
};
