// Loads the Blender-authored stack and returns handles to the parts the rig animates.
// Object names come from 3d/build_architecture_stack.py.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const LAYER_COUNT = 6;
const LAYER_PREFIXES = ['Layer_1', 'Layer_2', 'Layer_3', 'Layer_4', 'Layer_5', 'Layer_6'];
const EMISSIVE_SCALE = 0.24; // Cycles strengths are too hot for a tone-mapped realtime view

const findByPrefix = (root, prefix) => {
  let match = null;
  root.traverse((node) => {
    if (!match && node.name.startsWith(prefix)) match = node;
  });
  if (!match) throw new Error(`Model is missing "${prefix}"`);
  return match;
};

/** Gives each part its own material instances so it can be lit or dimmed on its own. */
const ownMaterials = (part) => {
  const cache = new Map();
  const handles = [];
  part.traverse((node) => {
    if (!node.isMesh) return;
    if (!cache.has(node.material)) {
      const material = node.material.clone();
      material.emissiveIntensity *= EMISSIVE_SCALE;
      cache.set(node.material, material);
      handles.push({ material, color: material.color.clone(), emissive: material.emissiveIntensity });
    }
    node.material = cache.get(node.material);
  });
  return handles;
};

export const setBrightness = (handles, body, glow) => {
  for (const { material, color, emissive } of handles) {
    material.color.copy(color).multiplyScalar(body);
    material.emissiveIntensity = emissive * glow;
  }
};

export const loadStack = async (url) => {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const root = gltf.scene;

  const layers = LAYER_PREFIXES.map((prefix) => {
    const pivot = findByPrefix(root, prefix);
    return { pivot, baseY: pivot.position.y, materials: ownMaterials(pivot), weight: 1 };
  });
  const single = (name) => {
    const node = findByPrefix(root, name);
    return { node, baseY: node.position.y, materials: ownMaterials(node) };
  };

  return {
    root,
    layers,
    beam: single('Core_Beam'),
    rails: single('Security_Rails'),
    rings: [single('Anim_Ring_A'), single('Anim_Ring_B')],
    crown: findByPrefix(root, 'Anim_Crown'),
    orb: findByPrefix(root, 'Anim_AgentOrb'),
    buses: [1, 2, 3, 4].map((n) => findByPrefix(root, `Anim_Bus_${n}`)),
  };
};
