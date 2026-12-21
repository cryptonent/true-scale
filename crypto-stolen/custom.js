// Objects a scene brings itself: a GLB, glTF or STL file, or a plain box or
// cylinder, stood at its true height and glazed like the library models.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const PORCELAIN = '#e8e2d6';
const MAX_TRIS = 400000;

// Colour of each texel of a texture, read once, at most 512 px across.
function texels(tex) {
  const img = tex?.image;
  if (!img || !img.width) return null;
  const k = Math.min(1, 512 / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k));
  const h = Math.max(1, Math.round(img.height * k));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  return { w, h, px: g.getImageData(0, 0, w, h).data, flipY: tex.flipY };
}

const srgb = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

// One geometry with a colour per vertex: the material's colour times its
// texture at that vertex, or the scene's paint if it sets one.
function painted(geo, mat, paint) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const base = new T.Color(paint ?? (mat?.color ? '#' + mat.color.getHexString() : PORCELAIN));
  const tx = paint ? null : texels(mat?.map);
  const uv = g.attributes.uv;
  const vc = paint ? null : g.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    let r = base.r, gg = base.g, b = base.b;
    if (tx && uv) {
      let u = uv.getX(i) % 1, v = uv.getY(i) % 1;
      if (u < 0) u += 1;
      if (v < 0) v += 1;
      if (tx.flipY) v = 1 - v;
      const x = Math.min(tx.w - 1, Math.floor(u * tx.w));
      const y = Math.min(tx.h - 1, Math.floor(v * tx.h));
      const o = (y * tx.w + x) * 4;
      r *= srgb(tx.px[o] / 255);
      gg *= srgb(tx.px[o + 1] / 255);
      b *= srgb(tx.px[o + 2] / 255);
    }
    if (vc) {
      r *= vc.getX(i);
      gg *= vc.getY(i);
      b *= vc.getZ(i);
    }
    col[i * 3] = r;
    col[i * 3 + 1] = gg;
    col[i * 3 + 2] = b;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', pos);
  out.setAttribute('color', new T.BufferAttribute(col, 3));
  return out;
}

async function fromFile(d) {
  const url = new URL(d.model, document.baseURI).href;
  const parts = [];
  const paints = Array.isArray(d.paint) ? d.paint : d.paint ? [d.paint] : null;
  if (/\.stl$/i.test(d.model)) {
    const geo = await new STLLoader().loadAsync(url);
    // STL files are usually drawn z up.
    if ((d.up ?? 'z') === 'z') geo.rotateX(-Math.PI / 2);
    parts.push(painted(geo, null, paints?.[0] ?? PORCELAIN));
  } else {
    const gltf = await new GLTFLoader().loadAsync(url);
    const root = gltf.scene;
    if (d.up === 'z') root.rotation.x = -Math.PI / 2;
    root.updateMatrixWorld(true);
    let k = 0;
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes.position) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const groups = o.geometry.groups.length && mats.length > 1 ? o.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const grp of groups) {
        let geo = o.geometry;
        if (groups.length > 1) {
          const src = geo.index ? geo.toNonIndexed() : geo;
          const n = Math.min(grp.count, src.attributes.position.count - grp.start);
          geo = new T.BufferGeometry();
          for (const [name, a] of Object.entries(src.attributes)) {
            geo.setAttribute(name, new T.BufferAttribute(a.array.slice(grp.start * a.itemSize, (grp.start + n) * a.itemSize), a.itemSize, a.normalized));
          }
        }
        const p = painted(geo, mats[grp.materialIndex] ?? mats[0], paints ? paints[k % paints.length] : null);
        p.applyMatrix4(o.matrixWorld);
        parts.push(p);
        k++;
      }
    });
  }
  if (!parts.length) throw new Error(`${d.model}: no meshes in the file`);
  return mergeGeometries(parts, false);
}

function fromShape(d) {
  const [a = d.h * 0.4, b = a] = d.size ?? [];
  const geo = d.shape === 'cylinder' ? new T.CylinderGeometry(a / 2, a / 2, d.h, 64) : new T.BoxGeometry(a, d.h, b);
  geo.translate(0, d.h / 2, 0);
  return painted(geo, null, (Array.isArray(d.paint) ? d.paint[0] : d.paint) ?? PORCELAIN);
}

// The loaded object as one mesh named 'model', standing on y = 0, centred,
// and scaled so its top is at the landmark's true height.
export async function loadCustom(d) {
  let geo = d.model ? await fromFile(d) : fromShape(d);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const tall = bb.max.y - bb.min.y;
  if (!(tall > 0)) throw new Error(`${d.id}: the model has no height`);
  // A file drawn with a different axis up comes in lying on its side.
  const wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
  if (d.model && !d.up && wide > tall * 2.5)
    console.warn(`true-scale: ${d.id} is ${(wide / tall).toFixed(1)} times wider than it is tall. If it is lying on its side, set up: '${/\.stl$/i.test(d.model) ? 'y' : 'z'}' on it.`);
  const k = d.h / tall;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(k, k, k);
  const tris = geo.attributes.position.count / 3;
  if (tris > MAX_TRIS) console.warn(`true-scale: ${d.id} has ${Math.round(tris).toLocaleString()} triangles; under ${MAX_TRIS.toLocaleString()} keeps phones smooth`);
  // Faceted edges like the library models, unless the object is organic.
  if (d.smooth) {
    geo = mergeVertices(geo);
    geo.computeVertexNormals();
  } else {
    const s = 1000 / Math.max(d.h, 1e-6);
    geo.scale(s, s, s);
    const out = toCreasedNormals(geo, (38 * Math.PI) / 180);
    out.scale(1 / s, 1 / s, 1 / s);
    geo = out;
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mat = new T.MeshPhysicalMaterial({
    roughness: d.rough ?? 0.46,
    metalness: d.metal ?? 0,
    clearcoat: d.shine ?? 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.55,
    vertexColors: true,
    side: T.DoubleSide,
  });
  return () => {
    const g = new T.Group();
    const m = new T.Mesh(geo, mat);
    m.name = 'model';
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return g;
  };
}

