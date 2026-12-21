import * as T from 'three';
import { painted } from './mint.js';

// A soft dark pool under each object, in place of a cast shadow.
export function pad() {
  const map = painted(128, (c, n) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#020208');
    g.addColorStop(0.55, '#02020a9c');
    g.addColorStop(1, '#02020b00');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI * 0.5;
  m.renderOrder = 1;
  return m;
}
