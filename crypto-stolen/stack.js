import * as T from 'three';

// One coin: the struck profile with a raised rim and a fluted edge. Unit
// radius, unit thickness, centred on the origin.
export function coinGeometry() {
  return new T.LatheGeometry(
    [
      [0, -0.5],
      [0.96, -0.5],
      [0.997, -0.37],
      [1, -0.295],
      [1, 0.29],
      [0.995, 0.369],
      [0.967, 0.496],
      [0.895, 0.496],
      [0.874, 0.39],
      [0, 0.39],
    ].map((x) => new T.Vector2(...x)),
    96,
  );
}

// Reeding on the edge, shaded darker towards the foot of each coin.
export function reeded(mat) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 coord;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoord=position;');
    s.fragmentShader =
      'varying vec3 coord;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     float a=atan(coord.x,coord.z)*126.;
     float reed=(.5+.5*cos(a))*(1.-smoothstep(.6,3.,fwidth(a)));
     diffuseColor.rgb*=.65+.35*smoothstep(-.44,.18,coord.y);
     diffuseColor.rgb*=1.-.55*reed*(1.-smoothstep(.28,.34,abs(coord.y)));
   `,
      );
  };
  return mat;
}

// One unit of any shape, centred on the origin: half as wide as it is along
// x (so 1 there), unit thickness, and `a` times as deep along z as it is
// wide. Coins and discs are round (a = 1).
export function unitGeometry(shape, a = 1) {
  if (shape === 'coin') return coinGeometry();
  if (shape === 'disc') return new T.CylinderGeometry(1, 1, 1, 96);
  return new T.BoxGeometry(2, 1, 2 * a);
}

// The stack, drawn as rows of coins registered to the base. Up close every
// row is one coin. Far away the rows keep a coin's proportions, so each one
// stands for many coins, and only the rows in view are drawn.
export function column(unit, capacity = 440) {
  const geo = unitGeometry(unit.shape, unit.a);
  const mat = new T.MeshStandardMaterial({ color: unit.color, metalness: unit.metal, roughness: unit.rough, envMapIntensity: 0.68 });
  if (unit.shape === 'coin') reeded(mat);
  const mesh = new T.InstancedMesh(geo, mat, capacity);
  mesh.frustumCulled = false;
  const row = new T.Object3D();
  return {
    mesh,
    geo,
    mat,
    fill(height, r, pitch, y0, y1) {
      const first = Math.max(0, Math.floor(y0 / pitch));
      const end = Math.min(Math.ceil(height / pitch), Math.ceil(y1 / pitch));
      let j = 0;
      for (let k = first; k < end && j < capacity; k++) {
        const bottom = k * pitch;
        const th = Math.min(pitch, height - bottom);
        if (th < 1e-7) break;
        row.position.set(r * 0.016 * Math.sin(k * 37), bottom + th * 0.5, r * 0.013 * Math.sin(k * 16));
        row.rotation.y = Math.sin(k * 37) * 0.09;
        row.scale.set(r, th, r);
        row.updateMatrix();
        mesh.setMatrixAt(j++, row.matrix);
      }
      mesh.count = j;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
