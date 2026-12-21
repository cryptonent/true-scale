import * as THREE from 'three';
export function studioEnv(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color('#040302');
  const meshes = [];
  const place = (mesh, pos) => {
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
    meshes.push(mesh);
  };
  const panel = (w, h, color, power, pos) =>
    place(
      new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(power),
          side: THREE.DoubleSide,
        }),
      ),
      pos,
    );
  const fade = (w, h, color, top, bottom, pos) => {
    const geo = new THREE.PlaneGeometry(w, h, 1, 12);
    const base = new THREE.Color(color);
    const cols = [];
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = (p.getY(i) / h + 0.5) ** 1.6;
      const pw = bottom + (top - bottom) * k;
      cols.push(base.r * pw, base.g * pw, base.b * pw);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    place(
      new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
      pos,
    );
  };
  fade(9, 5, '#ffe6bd', 3.4, 0.18, [6.5, 0.6, 5]);
  fade(7, 5, '#ffd9a0', 2.2, 0.12, [8, 0.4, -1]);
  fade(7, 5, '#ffe6bd', 1.6, 0.1, [1.5, 0.8, 8]);
  panel(2.4, 10, '#fff1d8', 4.5, [-5.5, 3, 6]);
  panel(1.4, 9, '#ffad45', 7, [7.5, 1, -3]);
  panel(1.1, 7, '#ffd27e', 4, [-7.5, -0.5, -4]);
  panel(9, 1.3, '#fff6e6', 2.4, [0, 7.5, 1]);
  panel(12, 5, '#ffe2ae', 1.9, [-0.8, 3, -8]);
  panel(12, 12, '#2c1f0e', 1, [0, -7, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(env, 0.035);
  pmrem.dispose();
  for (const m of meshes) {
    m.geometry.dispose();
    m.material.dispose();
  }
  return target.texture;
}
