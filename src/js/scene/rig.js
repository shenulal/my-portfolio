// Pose and camera logic. Mirrors set_pose() in 3d/stage.py so the live view matches the stills.
import { MathUtils } from 'three';
import { LAYER_COUNT, setBrightness } from './model.js';

const { damp, degToRad, lerp } = MathUtils;

const EXPLODE_STEP = 0.62;
const STACK_MID = 1.57;
const BEAM_SPAN = 4.2;
const BUS_SPACING = 0.58;
const SECURITY_FOCUS = LAYER_COUNT;
const FOV = 30;
const BASE_AZIMUTH = degToRad(-38);
const SMOOTHING = 3.2;
const LAYER_LOOK_OFFSET = 0.2; // aim slightly above a focused layer's deck

/** Views: half extents of what must stay in frame, look-at height and camera elevation. */
const VIEWS = {
  hero: { explode: 0.25, halfWidth: 3.75, halfHeight: 3.7, targetY: 1.95, elevation: 21 },
  overview: { explode: 1, halfWidth: 3.9, halfHeight: 5.1, targetY: 1.75, elevation: 17 },
  layer: { explode: 1, halfWidth: 2.9, halfHeight: 2.2, targetY: 0, elevation: 27 },
  security: { explode: 0.45, halfWidth: 3.9, halfHeight: 4.2, targetY: 1.8, elevation: 24 },
  emblem: { halfWidth: 2.5, halfHeight: 1.3, elevation: 31 },
};

export const layerOffset = (index, explode) => (2.5 - index) * EXPLODE_STEP * explode;

export const fitDistance = (halfWidth, halfHeight, aspect) => {
  const tan = Math.tan(degToRad(FOV) / 2);
  return Math.max(halfHeight / tan, halfWidth / (tan * aspect)) * 1.04;
};

export const createRig = (stack, camera) => {
  const state = { explode: 0.25, targetY: 1.95, elevation: 21, distance: 14, yaw: 0, ring: 1, time: 0 };
  let mode = 'hero';
  let focus = -1;
  let soloLayer = -1; // emblem mode shows one layer on its own
  let yawTarget = null; // null = free spin (hero)
  let yawVelocity = 0;
  camera.fov = FOV;

  const layerY = (index, explode) => stack.layers[index].baseY + layerOffset(index, explode);

  const viewFor = () => {
    if (mode === 'hero') return VIEWS.hero;
    if (mode === 'emblem') return { ...VIEWS.emblem, explode: state.explode, targetY: layerY(soloLayer, state.explode) + LAYER_LOOK_OFFSET };
    if (focus === SECURITY_FOCUS) return VIEWS.security;
    if (focus >= 0) return { ...VIEWS.layer, targetY: layerY(focus, 1) + LAYER_LOOK_OFFSET };
    return VIEWS.overview;
  };

  const poseModel = (dt) => {
    const solo = mode === 'emblem';
    for (const part of [stack.beam, stack.rails, ...stack.rings]) part.node.visible = !solo;
    stack.layers.forEach((layer, index) => {
      layer.pivot.visible = !solo || index === soloLayer;
      layer.pivot.position.y = layerY(index, state.explode);
      const lit = solo || focus < 0 || focus === index;
      const target = lit ? 1 : focus === SECURITY_FOCUS ? 0.55 : 0.1;
      layer.weight = damp(layer.weight, target, SMOOTHING, dt);
      const boost = focus === index ? 1.5 : 1;
      setBrightness(layer.materials, lerp(0.12, 1, layer.weight), layer.weight * boost);
    });
    const stretch = 1 + (state.explode * 5 * EXPLODE_STEP) / BEAM_SPAN;
    stack.beam.node.scale.y = stretch;
    stack.rails.node.scale.y = stretch;
    stack.rings[0].node.position.y = STACK_MID + 0.9 * state.explode;
    stack.rings[1].node.position.y = STACK_MID - 0.9 * state.explode;

    state.ring = damp(state.ring, focus === SECURITY_FOCUS ? 2.2 : focus >= 0 ? 0.45 : 1, SMOOTHING, dt);
    for (const ring of stack.rings) setBrightness(ring.materials, lerp(0.4, 1, Math.min(state.ring, 1)), state.ring);
    setBrightness(stack.rails.materials, 1, state.ring);
    setBrightness(stack.beam.materials, 1, 0.85 + 0.15 * Math.sin(state.time * 2.2));

    stack.rings[0].node.rotateY(dt * 0.22);
    stack.rings[1].node.rotateY(-dt * 0.16);
    stack.crown.rotateY(dt * 0.7);
    stack.orb.rotateY(dt * 0.9);
    stack.orb.rotateX(dt * 0.35);
    stack.buses.forEach((bus, index) => {
      // neighbouring rails run in opposite directions; one spacing of travel loops seamlessly
      const phase = (state.time * 0.5 + index * 0.17) % BUS_SPACING;
      bus.position.x = index % 2 === 0 ? phase : BUS_SPACING - phase;
    });
  };

  const poseCamera = (dt, aspect) => {
    const view = viewFor();
    state.explode = damp(state.explode, view.explode, SMOOTHING, dt);
    state.targetY = damp(state.targetY, view.targetY, SMOOTHING, dt);
    state.elevation = damp(state.elevation, view.elevation, SMOOTHING, dt);
    state.distance = damp(state.distance, fitDistance(view.halfWidth, view.halfHeight, aspect), SMOOTHING, dt);

    if (yawTarget === null) {
      yawVelocity = damp(yawVelocity, 0.11, 1.5, dt);
      state.yaw += yawVelocity * dt;
    } else {
      state.yaw = damp(state.yaw, yawTarget, SMOOTHING, dt);
    }
    stack.root.rotation.y = state.yaw;

    const elevation = degToRad(state.elevation);
    const flat = state.distance * Math.cos(elevation);
    camera.position.set(flat * Math.sin(BASE_AZIMUTH), state.targetY + state.distance * Math.sin(elevation), flat * Math.cos(BASE_AZIMUTH));
    camera.lookAt(0, state.targetY, 0);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };

  return {
    update(dt, aspect) {
      state.time += dt;
      poseCamera(dt, aspect);
      poseModel(dt);
    },
    /** Skip the easing, e.g. when the canvas moves to another stage. */
    snap(aspect) {
      const view = viewFor();
      if (mode === 'emblem') for (const layer of stack.layers) layer.weight = 1;
      Object.assign(state, {
        explode: mode === 'hero' ? view.explode : state.explode,
        targetY: view.targetY,
        elevation: view.elevation,
        distance: fitDistance(view.halfWidth, view.halfHeight, aspect),
      });
    },
    setMode(next, layer = -1) {
      mode = next;
      soloLayer = next === 'emblem' ? layer : -1;
      if (next !== 'architecture') {
        focus = -1;
        yawTarget = null;
      } else if (yawTarget === null) {
        // settle on the nearest turn that shows the front of the stack
        yawTarget = Math.round(state.yaw / (Math.PI * 2)) * Math.PI * 2;
      }
    },
    setFocus(next) {
      focus = next;
      if (yawTarget === null) return;
      const turn = Math.round(state.yaw / (Math.PI * 2)) * Math.PI * 2;
      const step = next < 0 ? 0 : next === SECURITY_FOCUS ? 0.5 : (next - 2.5) * 0.16;
      yawTarget = turn + step;
    },
    view: () => ({ mode, focus }),
    nudge(radians) {
      if (yawTarget === null) {
        state.yaw += radians;
        yawVelocity = 0;
      }
    },
    fling(velocity) {
      if (yawTarget === null) yawVelocity = MathUtils.clamp(velocity, -4, 4);
    },
  };
};

export { SECURITY_FOCUS };
