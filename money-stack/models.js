// Landmark geometry. Every landmark, from the die to the planes, is a baked
// model (meshes.js) in its own paint; this file also builds the Aurus coin
// and the planes' contrails.
// Units are metres; each model stands on y = 0 at its true height.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attachMesh, BOUNDS } from './meshes.js';

export const COIN = { r: 0.01213, t: 0.00175 }; // a US quarter: 24.26 mm across, 1.75 mm thick
export const GOLD = '#e9b53a';

export const MAT = {
  clay: new THREE.MeshStandardMaterial({ color: '#4a4743', roughness: 0.72, metalness: 0.03, envMapIntensity: 0.55 }),
  deep: new THREE.MeshStandardMaterial({ color: '#2a2826', roughness: 0.78, metalness: 0.03, envMapIntensity: 0.45 }),
  glass: new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.14, metalness: 0.4, envMapIntensity: 1.1 }),
  bone: new THREE.MeshStandardMaterial({ color: '#d2cabb', roughness: 0.6, metalness: 0.0, envMapIntensity: 0.5 }),
  trail: new THREE.MeshBasicMaterial({ color: '#efe9df', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
};
MAT.trail.alphaMap = rampTexture();

export const EDGE = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.3, depthWrite: false });
const EDGED = { clay: true, deep: true, bone: true };

function rampTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 4;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#000');
  grad.addColorStop(0.7, '#777');
  grad.addColorStop(1, '#fff');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 4);
  return new THREE.CanvasTexture(c);
}

// Collects parts per material and merges them, so a model is a handful of draw calls.
class Kit {
  constructor() { this.parts = {}; }
  add(geo, mat, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], q } = {}) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      new THREE.Vector3(...s),
    );
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    (this.parts[mat] ||= []).push(g);
    return this;
  }
  build({ edgeAngle = 32 } = {}) {
    const group = new THREE.Group();
    for (const [key, list] of Object.entries(this.parts)) {
      const geo = mergeGeometries(list, false);
      const mesh = new THREE.Mesh(geo, MAT[key]);
      mesh.castShadow = key !== 'trail';
      mesh.receiveShadow = key !== 'trail';
      group.add(mesh);
      if (EDGED[key]) group.add(new THREE.LineSegments(edgesOf(geo, edgeAngle), EDGE));
    }
    return group;
  }
}

// EdgesGeometry rounds positions to 4 decimals, which merges detail on
// millimetre models; work at a normalised size and scale back.
function edgesOf(geo, angle) {
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()).length() || 1;
  const k = 100 / size;
  const g = geo.clone();
  g.scale(k, k, k);
  const e = new THREE.EdgesGeometry(g, angle);
  e.scale(1 / k, 1 / k, 1 / k);
  g.dispose();
  return e;
}

const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));

// ---------------------------------------------------------------- the Aurus mark

// The arrow from Logo.svg as one outline, in the logo's 24-unit space, y down.
const OUTLINE = [
  { to: [19.7081, 4.25732] },
  { to: [19.7081, 19.7033] },
  { to: [14.1745, 19.7033] },
  { to: [14.1745, 14.1696] },
  { c1: [11.3844, 15.9509], c2: [9.6801, 17.1902], to: [9.6801, 19.7046] },
  { to: [4.1543, 19.7046] },
  { c1: [4.1543, 14.3139], c2: [8.0231, 11.5747], to: [10.8396, 9.7614] },
  { to: [4.17773, 9.7614] },
  { to: [4.17773, 4.25732] },
];
const OUTLINE_START = [4.17773, 4.25732];
const MARK_CENTER = [11.93, 11.98];
export const MARK_SIZE = 15.55;

export function markShape() {
  const s = new THREE.Shape();
  const P = ([x, y]) => [x - MARK_CENTER[0], MARK_CENTER[1] - y];
  s.moveTo(...P(OUTLINE_START));
  for (const seg of OUTLINE) {
    if (seg.c1) s.bezierCurveTo(...P(seg.c1), ...P(seg.c2), ...P(seg.to));
    else s.lineTo(...P(seg.to));
  }
  s.closePath();
  return s;
}

export const goldMaterial = () =>
  new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.27, envMapIntensity: 1.35 });

export const emberMaterial = () =>
  new THREE.MeshStandardMaterial({
    color: '#e8622a', metalness: 0.88, roughness: 0.33, envMapIntensity: 1.05,
    emissive: '#ff3c0c', emissiveIntensity: 0.14,
  });

// The Aurus fee: one gold coin with the arrow raised on its face, lying flat.
export function buildAurusCoin() {
  const { r, t } = COIN;
  const gold = goldMaterial();
  const g = new THREE.Group();
  const prof = v2([
    [0.00001, 0], [r * 0.962, 0], [r, t * 0.14], [r, t * 0.86], [r * 0.962, t],
    [r * 0.9, t], [r * 0.878, t * 0.84], [0.00001, t * 0.84],
  ]);
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), gold);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const s = (r * 1.2) / MARK_SIZE;
  const arrowGeo = new THREE.ExtrudeGeometry(markShape(), {
    depth: 0.34, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 3, curveSegments: 16,
  });
  arrowGeo.scale(s, s, s);
  arrowGeo.rotateX(-Math.PI / 2);
  const arrow = new THREE.Mesh(arrowGeo, gold);
  arrow.position.y = t * 0.84;
  arrow.rotation.y = 0.55;
  arrow.castShadow = arrow.receiveShadow = true;
  g.add(arrow);
  return g;
}

// ---------------------------------------------------------------- landmarks

function dropLine(h) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h, 0)]);
  const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: '#d2cabb', dashSize: h * 0.012, gapSize: h * 0.01, transparent: true, opacity: 0.4 }));
  line.computeLineDistances();
  return line;
}

// A plane at its cruising height, nose along +x, with a contrail behind it.
function flying(plane, h, tail) {
  const trails = new Kit();
  trails.add(new THREE.PlaneGeometry(7000, 42), 'trail', { p: [-3500 + tail, 0, 0] });
  const trail = trails.build();
  trail.name = 'trail';
  plane.name = 'obj';
  plane.add(trail);
  plane.position.y = h;
  const g = new THREE.Group();
  g.add(plane, dropLine(h));
  return g;
}

const baked = (id) => () => attachMesh(new THREE.Group(), id);
// A baked plane at its cruising height, with the contrail from its tail.
const jet = (id, h) => () => flying(attachMesh(new THREE.Group(), id), h, BOUNDS[id][0][0]);

// A height beyond the planes: a small light at that height (or, given its
// radius, a body such as the Moon at true size), with the same drop line.
const DOT = new THREE.MeshBasicMaterial({ color: '#e8eefc' });
const BODY = new THREE.MeshStandardMaterial({ color: '#bdb7ab', roughness: 0.95, metalness: 0 });
export function orbit(h, r = 0) {
  const obj = new THREE.Group();
  obj.name = 'obj';
  obj.position.y = h;
  obj.userData.r = r;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), r ? BODY : DOT);
  ball.name = 'model';
  const bounds = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
  bounds.name = 'bounds';
  bounds.visible = false;
  obj.add(ball, bounds);
  const g = new THREE.Group();
  g.add(obj, dropLine(h));
  return g;
}

export const LANDMARKS = [
  { id: 'die', name: 'A die', ref: 'a die', h: 0.016, label: '16 mm', rotY: 0.6, baked: true, build: baked('die') },
  { id: 'phone', name: 'A phone', ref: 'a phone', h: 0.147, label: '14.7 cm', rotY: -0.35, baked: true, build: baked('phone') },
  { id: 'pin', name: 'A bowling pin', ref: 'a bowling pin', h: 0.381, label: '38 cm', rotY: 0, baked: true, build: baked('pin') },
  { id: 'cone', name: 'A traffic cone', ref: 'a traffic cone', h: 0.71, label: '71 cm', rotY: 0.4, baked: true, build: baked('cone') },
  { id: 'person', name: 'A person', ref: 'a person', h: 1.75, label: '1.75 m', rotY: -0.3, baked: true, build: baked('person') },
  { id: 'bus', name: 'A double-decker bus', ref: 'a double-decker bus', h: 4.4, label: '4.4 m', rotY: 0.55, baked: true, build: baked('bus') },
  { id: 'house', name: 'A two-storey house', ref: 'a two-storey house', h: 8, label: '8 m', rotY: -0.5, baked: true, build: baked('house') },
  { id: 'pisa', name: 'Leaning Tower of Pisa', ref: 'the Leaning Tower of Pisa', h: 56, label: '56 m', rotY: 0, baked: true, build: baked('pisa') },
  { id: 'bigben', name: 'Big Ben', ref: 'Big Ben', h: 96, label: '96 m', rotY: -0.55, baked: true, build: baked('bigben') },
  { id: 'pyramid', name: 'Great Pyramid of Giza', ref: 'the Great Pyramid', h: 138.5, label: '138.5 m', rotY: -0.35, baked: true, build: baked('pyramid') },
  { id: 'eiffel', name: 'Eiffel Tower', ref: 'the Eiffel Tower', h: 330, label: '330 m', rotY: -0.3, baked: true, build: baked('eiffel') },
  { id: 'esb', name: 'Empire State Building', ref: 'the Empire State Building', h: 443, label: '443 m', rotY: -0.5, baked: true, build: baked('esb') },
  { id: 'burj', name: 'Burj Khalifa', ref: 'the Burj Khalifa', h: 828, label: '828 m', rotY: 0.25, baked: true, build: baked('burj') },
  { id: 'fuji', name: 'Mount Fuji', ref: 'Mount Fuji', h: 3776, label: '3,776 m', kind: 'mountain', rotY: 0, baked: true, build: baked('fuji') },
  { id: 'everest', name: 'Mount Everest', ref: 'Mount Everest', h: 8849, label: '8,849 m', kind: 'mountain', rotY: 0, baked: true, build: baked('everest') },
  { id: 'b747', name: 'Boeing 747 cruising', ref: "a 747's cruising height", h: 10700, label: '10.7 km', kind: 'altitude', top: 15, baked: true, build: jet('b747', 10700) },
  { id: 'concorde', name: 'Concorde cruising', ref: "Concorde's cruising height", h: 18300, label: 'up to 18.3 km', kind: 'altitude', top: 11.5, baked: true, build: jet('concorde', 18300) },
  { id: 'sr71', name: 'SR-71 Blackbird cruising', ref: "an SR-71's cruising height", h: 25900, label: '25.9 km', kind: 'altitude', top: 5.4, baked: true, build: jet('sr71', 25900) },
  { id: 'iss', name: 'Space station orbit', ref: "the space station's orbit", h: 400000, label: 'about 400 km', kind: 'orbit', baked: true, build: () => orbit(400000) },
  { id: 'gps', name: 'GPS satellites', ref: 'GPS satellites', h: 20200000, label: '20,200 km', kind: 'orbit', baked: true, build: () => orbit(20200000) },
  { id: 'geo', name: 'Geostationary satellites', ref: 'geostationary satellites', h: 35786000, label: '35,786 km', kind: 'orbit', baked: true, build: () => orbit(35786000) },
  { id: 'moon', name: 'The Moon', ref: 'the Moon', h: 384400000, label: '384,400 km away', kind: 'orbit', r: 1737400, baked: true, build: () => orbit(384400000, 1737400) },
];
