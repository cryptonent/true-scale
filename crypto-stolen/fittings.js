import * as T from 'three';
import { painted } from './mint.js';

const finish = (color, metalness = 0.22, roughness = 0.29) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    envMapIntensity: 0.72,
  });
const pearl = finish('#e0efff'),
  brass = finish('#edb666', 0.74, 0.25),
  navy = finish('#182f51', 0.43),
  glass = finish('#0c2544', 0.37, 0.17),
  rim = finish('#94abc2', 0.72);
const luminous = finish('#fff0ce');
luminous.emissive.set('#d99853');
export function finishModel(id, g) {
  g.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const mat = o.material,
      kind = mat.userData.finish;
    if (kind && kind !== 'trail') {
      o.material = kind === 'glass' ? glass : kind === 'deep' ? navy : kind === 'bone' ? luminous : pearl;
    }
  });
}
const etch = painted(1024, (c, w) => {
  c.translate(w / 2, w / 2);
  for (const r of [421, 464, 482, 493]) {
    c.strokeStyle = r === 482 ? '#fff1c1' : '#d59d4d';
    c.lineWidth = r === 482 ? 6 : 3;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 120; i++) {
    c.rotate(Math.PI / 60);
    c.fillStyle = i % 5 ? '#a9c0d5' : '#ffcf80';
    c.fillRect(-2, 428, 4, i % 5 ? 12 : 27);
  }
  const shade = c.createRadialGradient(0, 0, 48, 0, 0, 391);
  shade.addColorStop(0, '#020710fc');
  shade.addColorStop(1, '#07132300');
  c.fillStyle = shade;
  c.fillRect(-410, -410, 820, 820);
});
const face = new T.MeshBasicMaterial({ map: etch, transparent: true, depthWrite: false, toneMapped: false });
export function baseplate(radius) {
  const g = new T.Group();
  for (const [r, h, y, m] of [
    [1, 0.045, -0.073, navy],
    [0.99, 0.014, -0.045, brass],
    [0.975, 0.031, -0.0225, rim],
    [0.96, 0.008, -0.004, navy],
  ]) {
    const ring = new T.Mesh(new T.CylinderGeometry(r, r, h, 96), m);
    ring.position.y = y;
    g.add(ring);
  }
  const dial = new T.Mesh(new T.PlaneGeometry(2, 2), face);
  dial.rotation.x = -Math.PI / 2;
  dial.position.y = 0.003;
  g.add(dial);
  g.scale.setScalar(radius);
  return g;
}
