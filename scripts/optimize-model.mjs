// Compresses the GLB exported from Blender for the web. Run with `npm run model -- <raw.glb>`.
// Output: assets/3d/stack.glb (welded, quantised, meshopt-compressed).
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { stat } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, reorder, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2] ?? path.join(ROOT, '3d/out/stack.glb');
const target = path.join(ROOT, 'assets/3d/stack.glb');

const main = async () => {
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read(source);
  await doc.transform(
    dedup(),
    prune({ keepLeaves: true }),
    weld(),
    reorder({ encoder: MeshoptEncoder }),
    quantize({ quantizePosition: 14, quantizeNormal: 10 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  await io.write(target, doc);
  const [before, after] = await Promise.all([stat(source), stat(target)]);
  const nodes = doc.getRoot().listNodes().map((n) => n.getName());
  console.log(`${(before.size / 1024).toFixed(0)} kB -> ${(after.size / 1024).toFixed(0)} kB, ${nodes.length} nodes`);
  console.log(nodes.join(', '));
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
