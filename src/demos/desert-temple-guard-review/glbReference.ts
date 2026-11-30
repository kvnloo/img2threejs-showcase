import * as THREE from 'three';
import { GLB_MIN_Y } from '../desert-temple-guard/createDesertTempleGuardModel';

/**
 * DEV-ONLY measurement view for desert-temple-guard (`?glbref=1` under `vite dev`). Kept OUT of the
 * demo's own source graph: the showcase's source-archive gate prohibits GLTFLoader there, and the GLB is
 * a measurement instrument that the shipped demo never fetches. Imported only by registry.ts behind
 * `import.meta.env.DEV`.
 */
/** Holder the viewer can add synchronously; the GLB instrument lands in it when loaded (dev only). */
export function createGlbReferenceHolder(): { group: THREE.Group; ready: Promise<void> } {
  const group = new THREE.Group();
  group.name = 'desert-temple-guard-glb-holder';
  const ready = createGlbReferenceForReview().then((g) => { if (g) group.add(g); });
  return { group, ready };
}

/** Dev-only measurement view: renders the GLB instrument itself with the same camera and lights. */
export async function createGlbReferenceForReview(): Promise<THREE.Group | null> {
  if (!import.meta.env.DEV) return null;
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const url = `${import.meta.env.BASE_URL}mesh/desert-temple-guard-baseline.glb`;
  const buf = await (await fetch(url)).arrayBuffer();
  if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== 'glTF') throw new Error('not a GLB (magic check)');
  const gltf = await new GLTFLoader().parseAsync(buf, '');
  const root = new THREE.Group();
  root.name = 'desert-temple-guard-glb-reference';
  gltf.scene.position.y = -GLB_MIN_Y;
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const std = m.material as THREE.MeshStandardMaterial;
    // The instrument's texture is a one-texel-per-vertex LOOKUP; filtering it across a triangle reads
    // neighbouring vertices' texels. Read each vertex's own texel into a colour attribute instead --
    // the same value export_sdf_surfaces.py baked -- and drop the map.
    const img = std.map?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
    const uv = m.geometry.getAttribute('uv') as THREE.BufferAttribute | undefined;
    if (img && uv) {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d', { willReadFrequently: true })!; ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, img.width, img.height).data;
      const col = new Float32Array(uv.count * 3);
      const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      for (let i = 0; i < uv.count; i += 1) {
        // GLTFLoader keeps glTF's top-left UV origin with flipY=false, so row = v * height.
        const x = Math.min(img.width - 1, Math.floor(uv.getX(i) * img.width));
        const y = Math.min(img.height - 1, Math.floor(uv.getY(i) * img.height));
        const k = (y * img.width + x) * 4;
        col[3 * i] = lin(px[k]); col[3 * i + 1] = lin(px[k + 1]); col[3 * i + 2] = lin(px[k + 2]);
      }
      m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      std.map = null; std.vertexColors = true; std.color.setRGB(1, 1, 1);
    }
    std.roughness = 0.85; std.metalness = 0; std.needsUpdate = true;
    m.castShadow = true; m.receiveShadow = true;
  });
  root.add(gltf.scene);
  return root;
}
