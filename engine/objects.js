import * as T from 'three';
import { painted } from './mint.js';
import { MAT, EDGE } from './models.js';

const enamel = new T.MeshStandardMaterial({
  color: '#fffdf5',
  metalness: 0.04,
  roughness: 0.235,
  envMapIntensity: 0.38,
});
const rubber = new T.MeshStandardMaterial({ color: '#212221', roughness: 0.5 });
// The phone's lit lock screen, laid on the glass of the baked phone.
function lockScreen() {
  const map = painted(
    512,
    (ctx, w) => {
      ctx.fillStyle = '#0b1e38';
      ctx.fillRect(0, 0, w, 1080);
      for (let j = 0; j < 4; j++) {
        const x = 330 - j * 168,
          y = 950 - j * 140;
        const g = ctx.createRadialGradient(x, y, 30, x, y, 470);
        g.addColorStop(0, '#081931');
        g.addColorStop(0.77, '#1b3856');
        g.addColorStop(0.98, '#9f8961');
        g.addColorStop(1, '#ffdc87');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 470, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.font = '600 126px Arial';
      ctx.fillText('9:41', 256, 248);
      ctx.beginPath();
      ctx.roundRect(168, 1045, 176, 8, 5);
      ctx.fill();
      ctx.fillStyle = 'black';
      ctx.beginPath();
      ctx.roundRect(181, 29, 150, 42, 22);
      ctx.fill();
    },
    1080,
  );
  const w = 0.0668, h = 0.143, r = 0.0086, x = w / 2, y = h / 2;
  const p = new T.Shape();
  p.moveTo(-x + r, -y);
  p.lineTo(x - r, -y);
  p.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  p.lineTo(x, y - r);
  p.absarc(x - r, y - r, r, 0, Math.PI / 2);
  p.lineTo(-x + r, y);
  p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  p.lineTo(-x, -y + r);
  p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const geo = new T.ShapeGeometry(p, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) geo.attributes.uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  const mat = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.73, roughness: 0.25, metalness: 0.14, envMapIntensity: 0.125 });
  const screen = new T.Mesh(geo, mat);
  // On the glass (which stands 0.5 mm proud of the 7.8 mm body), under the camera island.
  screen.position.set(0, 0.0735, 0.0039 + 0.00051);
  screen.name = 'screen';
  return screen;
}
export function build(d) {
  const g = d.build();
  if (d.id === 'phone') g.add(lockScreen());
  const alt = d.kind === 'altitude';
  const air = alt || d.kind === 'orbit';
  g.rotation.y = alt ? Math.PI + 0.34 : d.rotY || 0;
  if (d.id === 'phone') g.rotation.y = -0.4;
  if (alt) {
    const jet = g.getObjectByName('obj');
    jet.rotation.x = -0.4;
    jet.rotation.z = 0.075;
    g.getObjectByName('trail').scale.set(0.05, 0.02, 1);
  }
  const mats = [];
  g.traverse((o) => {
    if (!o.material) return;
    let m = o.material;
    if (m === EDGE) {
      o.visible = false;
      return;
    }
    if (m === MAT.clay) m = enamel;
    if (m === MAT.bone) m = enamel;
    if (m === MAT.glass || m === MAT.deep) m = rubber;
    const finish = Object.keys(MAT).find((k) => MAT[k] === o.material);
    o.material = m.clone();
    o.material.userData.finish = finish;
    mats.push([o.material, m.opacity, m.transparent]);
  });
  const box = new T.Box3().setFromObject(g);
  return {
    g,
    mats,
    width: air ? 0 : box.max.x - box.min.x,
    center: air ? 0 : (box.max.x + box.min.x) * 0.5,
    rot: g.rotation.y,
  };
}
