import * as T from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

import { BOUNDS } from './models/bounds.js';

// Landmark models, baked offline from free-licence sources (credited on the
// page): true size in metres, y up, base on y = 0 (planes centred, nose
// along +x). Each model holds quantized positions, a paint index and baked
// ambient occlusion per vertex, and meshopt-coded indices.
export { BOUNDS };
const cache = new Map();
// How many models the page has asked for and how many have arrived, so the
// film recorder can wait for all of them.
export const loading = { total: 0, done: 0 };

// Models download two at a time, in the order the page asks for: the ones
// nearest the trade size first, so a phone gets what is on screen before the
// far landmarks. Nothing starts until the page has given an order.
const waiting = new Map();
let order = null;
let running = 0;
function pump() {
  if (!order) return;
  while (running < 2 && waiting.size) {
    const id = order.find((k) => waiting.has(k)) ?? waiting.keys().next().value;
    const go = waiting.get(id);
    waiting.delete(id);
    running++;
    go(() => {
      running--;
      pump();
    });
  }
}
const turn = (id) => new Promise((go) => {
  waiting.set(id, go);
  pump();
});
export function loadFirst(ids) {
  order = ids;
  pump();
}
// Each model's colours, by the paint index baked into its vertices, and its
// glaze. Colours follow the real thing, finished as glazed miniatures under
// one light.
const LOOKS = {
  die: { paint: ['#efe9dc', '#15161a'], rough: 0.3 },
  phone: { paint: ['#8d8983', '#0f1219', '#050608'], rough: 0.3, metal: 0.35 },
  pin: { paint: ['#f1eee7', '#b3221b'], rough: 0.25 },
  cone: { paint: ['#e65a1e', '#1a1b1e', '#eeeeea'], rough: 0.55, shine: 0.4 },
  bus: { paint: ['#b3221b', '#1b1c1f', '#8d9196', '#e4dccb'], rough: 0.36 },
  house: { paint: ['#b9c3c9', '#3f434a', '#8f877c'] },
  pisa: { paint: ['#ebe4d5'] },
  bigben: { paint: ['#c8aa75', '#f0ebdc', '#c39a3e', '#3a3f47'] },
  pyramid: { paint: ['#c3a77c', '#b4986d', '#cdb288'], rough: 0.85, shine: 0.15 },
  eiffel: { paint: ['#7b5f43'], rough: 0.5 },
  esb: { paint: ['#bcb4a4', '#9aa1a8'] },
  burj: { paint: ['#aebccb', '#dde3e9'], rough: 0.2, metal: 0.45 },
  fuji: { paint: ['#5e5450', '#433c39', '#f3f2ee', '#3b4632'], rough: 0.85, shine: 0.15 },
  everest: { paint: ['#6a625a', '#46403a', '#f0f1f3'], rough: 0.85, shine: 0.15 },
  b747: { paint: ['#f0efea', '#b9bcc0'] },
  concorde: { paint: ['#f0efea'] },
  sr71: { paint: ['#17191e'], rough: 0.34, coat: 0.06 },
  person: { paint: ['#45464e', '#dde5ef', '#d19f7f', '#8f8882', '#141417'], rough: 0.78, shine: 0.08 },
};
// Smooth surfaces: the terrain and the scanned person.
const SMOOTH = new Set(['fuji', 'everest', 'person']);

export function loadMesh(id, crease = 38) {
  if (!cache.has(id))
    cache.set(
      id,
      (async () => {
        loading.total++;
        const done = await turn(id);
        const { default: b64 } = await import(`./models/${id}.js`).finally(done);
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const buf = bytes.buffer;
        await MeshoptDecoder.ready;
        const h = new DataView(buf);
        if (h.getUint32(0, true) !== 0x32525541) throw new Error(`${id}: bad file`);
        const nv = h.getUint32(4, true),
          ni = h.getUint32(8, true),
          vbl = h.getUint32(12, true),
          ibl = h.getUint32(16, true);
        const mn = [0, 1, 2].map((k) => h.getFloat32(20 + k * 4, true));
        const sc = [0, 1, 2].map((k) => h.getFloat32(32 + k * 4, true));
        const q = new Uint16Array(nv * 4);
        MeshoptDecoder.decodeVertexBuffer(new Uint8Array(q.buffer), nv, 8, new Uint8Array(buf, 48, vbl));
        const idx = new Uint32Array(ni);
        const io = 48 + vbl + ((4 - (vbl % 4)) % 4);
        MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), ni, 4, new Uint8Array(buf, io, ibl));
        const paint = LOOKS[id].paint.map((c) => new T.Color(c));
        const pos = new Float32Array(nv * 3);
        const col = new Float32Array(nv * 3);
        for (let i = 0; i < nv; i++) {
          for (let k = 0; k < 3; k++) pos[i * 3 + k] = mn[k] + q[i * 4 + k] * sc[k];
          // Occlusion darkens crevices; open surfaces keep their full colour.
          const o = (q[i * 4 + 3] & 255) / 255;
          const shade = 0.3 + 0.7 * Math.min(1, o * 1.12) ** 1.4;
          const c = paint[q[i * 4 + 3] >> 8] ?? paint[0];
          col[i * 3] = c.r * shade;
          col[i * 3 + 1] = c.g * shade;
          col[i * 3 + 2] = c.b * shade;
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('color', new T.BufferAttribute(col, 3));
        if (id === 'bus') {
          // The paint index travels with the bus, so its wheels can be lifted
          // out and turned (life.js).
          const part = new Float32Array(nv);
          for (let i = 0; i < nv; i++) part[i] = q[i * 4 + 3] >> 8;
          g.setAttribute('part', new T.BufferAttribute(part, 1));
        }
        g.setIndex(new T.BufferAttribute(idx, 1));
        // The crease pass welds corners on a 1 cm grid, so it runs at a
        // scale where the model is 1 km across, then scales back.
        g.computeBoundingBox();
        const span = g.boundingBox.getSize(new T.Vector3());
        const k = 1000 / Math.max(span.x, span.y, span.z);
        g.scale(k, k, k);
        const out = toCreasedNormals(g, (crease * Math.PI) / 180);
        out.scale(1 / k, 1 / k, 1 / k);
        g.dispose();
        out.computeBoundingBox();
        out.computeBoundingSphere();
        return out;
      })().finally(() => loading.done++),
    );
  return cache.get(id);
}

// A glaze over the vertex colours: a soft body under a clear glossy coat.
const GLAZES = {};
export function glazeFor(id) {
  const { rough = 0.46, metal = 0, shine = 1, coat = 0.1 } = LOOKS[id];
  GLAZES[id] ??= new T.MeshPhysicalMaterial({
    roughness: rough,
    metalness: metal,
    clearcoat: shine,
    clearcoatRoughness: coat,
    envMapIntensity: 0.55,
    vertexColors: true,
    side: T.DoubleSide,
  });
  return GLAZES[id];
}

// The bus body and its four wheels (tyres and hubs: paints 1 and 2). Each
// wheel is moved so its axle runs through its own origin, along z.
function splitWheels(geo) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color, part = geo.attributes.part;
  const keyOf = (i) => (part.getX(i) === 1 || part.getX(i) === 2 ? (pos.getX(i) < -0.8 ? 0 : 2) + (pos.getZ(i) < 0 ? 0 : 1) : -1);
  const lists = [[], [], [], [], []];
  for (let f = 0; f < pos.count; f += 3) lists[keyOf(f) + 1].push(f);
  const make = (faces, c) => {
    const g = new T.BufferGeometry();
    const n = faces.length * 3;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    let o = 0;
    for (const f of faces) for (let j = 0; j < 3; j++, o++) {
      const i = f + j;
      P.set([pos.getX(i) - c.x, pos.getY(i) - c.y, pos.getZ(i) - c.z], o * 3);
      N.set([nor.getX(i), nor.getY(i), nor.getZ(i)], o * 3);
      C.set([col.getX(i), col.getY(i), col.getZ(i)], o * 3);
    }
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  };
  const out = [[make(lists[0], new T.Vector3()), 'model']];
  for (let w = 1; w <= 4; w++) {
    if (!lists[w].length) continue;
    // The axle: the middle of the tyre's extent in x and y.
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const f of lists[w]) for (let j = 0; j < 3; j++) {
      x0 = Math.min(x0, pos.getX(f + j)); x1 = Math.max(x1, pos.getX(f + j));
      y0 = Math.min(y0, pos.getY(f + j)); y1 = Math.max(y1, pos.getY(f + j));
    }
    const at = new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, 0);
    out.push([make(lists[w], at), 'wheel', at, Math.max(x1 - x0, y1 - y0) / 2]);
  }
  return out;
}

// Put a model into a group once it has loaded. Until then an invisible box
// of the model's bounds stands in, so layout and plinths can be sized now.
export function attachMesh(group, id) {
  const [mn, mx] = BOUNDS[id];
  const stand = new T.Mesh(new T.BoxGeometry(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]));
  stand.position.set((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2);
  stand.visible = false;
  stand.name = 'bounds';
  group.add(stand);
  loadMesh(id, SMOOTH.has(id) ? 80 : 38).then(
    (geo) => {
      const parts = id === 'bus' ? splitWheels(geo) : [[geo, 'model']];
      for (const [g, name, at, r] of parts) {
        const m = new T.Mesh(g, glazeFor(id));
        m.castShadow = true;
        m.receiveShadow = true;
        m.name = name;
        if (at) m.position.copy(at);
        if (r) m.userData.r = r;
        group.add(m);
      }
    },
    (e) => console.warn('model', id, e),
  );
  return group;
}
