// Life for the landmarks: how each one arrives, and what it does while it
// stays. Every move ends where the model started, so labels, plinths and the
// camera framing never depend on it. With reduced motion, models simply
// appear and stay still.
import * as T from 'three';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const outCubic = (k) => 1 - (1 - k) ** 3;
const inOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const outBack = (k, c = 1.7) => 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
function outBounce(k) {
  const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
}

// How each landmark arrives. Buildings and the person rise out of the plinth
// behind a hot gold edge; the small objects fall or pop in; the bus drives
// on; the mountains swell up (the page's own scale-in); the planes fly in.
const ARRIVE = {
  die: 'tumble', phone: 'pop', pin: 'drop', cone: 'drop', person: 'build', bus: 'drive',
  house: 'build', pisa: 'build', bigben: 'build', pyramid: 'build', eiffel: 'build', esb: 'build', burj: 'build',
  fuji: 'rise', everest: 'rise', b747: 'fly', concorde: 'fly', sr71: 'fly',
  iss: 'pop', gps: 'pop', geo: 'pop', moon: 'pop',
};
const BUILD_TIME = { person: 1.2, house: 1.1, pisa: 1.3, bigben: 1.4, pyramid: 1.6, eiffel: 1.5, esb: 1.4, burj: 1.6 };
const PLINTH = 0.3; // seconds for the plinth to come up
const DELAY = 0.15; // the model starts once the plinth is partly up

function softTexture(stops, w = 128, h = 128, horizontal = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const g = horizontal ? x.createLinearGradient(0, 0, w, 0) : x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
let puff, plume, beacon, ring;
const puffTex = () => (puff ??= softTexture([[0, 'rgba(255,255,255,0.95)'], [0.45, 'rgba(250,250,252,0.55)'], [1, 'rgba(240,242,248,0)']]));
function ringTex() {
  if (ring) return ring;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.strokeStyle = 'rgba(255,214,120,1)';
  x.lineWidth = 5;
  x.shadowColor = 'rgba(255,190,80,0.9)';
  x.shadowBlur = 10;
  x.beginPath();
  x.arc(128, 128, 112, 0, Math.PI * 2);
  x.stroke();
  ring = new T.CanvasTexture(c);
  ring.colorSpace = T.SRGBColorSpace;
  return ring;
}
const beaconTex = () => (beacon ??= softTexture([[0, 'rgba(255,240,235,1)'], [0.18, 'rgba(255,70,50,0.95)'], [0.5, 'rgba(255,40,30,0.25)'], [1, 'rgba(255,30,20,0)']]));
function plumeTex() {
  if (plume) return plume;
  // Thick at the summit, thinning and fading downwind.
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const u = i / 25;
    const r = 30 * (1 - 0.65 * u);
    const g = x.createRadialGradient(12 + u * 220, 32 + Math.sin(u * 7) * 5 * u, 0, 12 + u * 220, 32 + Math.sin(u * 7) * 5 * u, r);
    g.addColorStop(0, `rgba(255,255,255,${0.42 * (1 - u) ** 1.3})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 64);
  }
  plume = new T.CanvasTexture(c);
  plume.colorSpace = T.SRGBColorSpace;
  return plume;
}

// The rising cut: the material is clipped above a world height, and the last
// stretch below the cut glows gold, like metal still hot from the pour.
function cutFor(mat) {
  if (mat.userData.cut) return mat.userData.cut;
  const plane = new T.Plane(new T.Vector3(0, -1, 0), 1e9);
  const u = { uCut: { value: 1e9 }, uBand: { value: 1 }, uGlow: { value: 0 } };
  mat.clippingPlanes = [plane];
  mat.clipShadows = true;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLifeY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLifeY = (modelMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLifeY;\nuniform float uCut, uBand, uGlow;')
      .replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\nfloat lifeK = uGlow * smoothstep(uCut - uBand, uCut, vLifeY);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.8, 0.42), lifeK);',
      );
  };
  mat.customProgramCacheKey = () => 'life-cut';
  mat.needsUpdate = true;
  return (mat.userData.cut = { plane, u });
}

const sprite = (map, color, blending = T.NormalBlending) =>
  new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending, opacity: 0 }));

const FULL = { rise: 1, shown: 1 };

export function makeLife(L, reduce) {
  const id = L.d.id;
  // Objects a scene brings arrive as it asks, else they build up.
  const kind = L.d.custom ? L.d.arrive || (L.d.kind === 'orbit' ? 'pop' : 'build') : ARRIVE[id] || 'rise';
  const M = L.model; // the landmark's group: plinth-relative, turned by rotY
  const rotY = M.rotation.y;
  const baseY = M.position.y;
  const h = L.d.h;
  const phase = L.i * 1.7; // so neighbours never move in step
  let mesh = null, top = h, cut = null;
  const extra = {};

  // Things that need the loaded mesh: its height, Pisa's lean, a summit.
  function onMesh(m) {
    mesh = m;
    m.geometry.computeBoundingBox();
    top = m.geometry.boundingBox.max.y;
    if (kind === 'build') cut = cutFor(m.material);
    const p = m.geometry.attributes.position;
    if (id === 'pisa') {
      // The lean: the centre of the top against the centre of the base.
      const b = [0, 0, 0], t = [0, 0, 0];
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const s = y < top * 0.06 ? b : y > top * 0.92 ? t : null;
        if (s) { s[0] += p.getX(i); s[1] += p.getZ(i); s[2]++; }
      }
      const dx = t[0] / t[2] - b[0] / b[2], dz = t[1] / t[2] - b[1] / b[2];
      const d = Math.hypot(dx, dz);
      extra.leanAxis = new T.Vector3(dz / d, 0, -dx / d);
      extra.lean = Math.atan2(d, top * 0.86);
    }
    if (id === 'fuji' || id === 'everest') {
      let best = -Infinity, px = 0, pz = 0;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > best) { best = p.getY(i); px = p.getX(i); pz = p.getZ(i); }
      extra.peak = new T.Vector3(px, best, pz);
      if (id === 'fuji') {
        // Low cloud drifting across the lower slopes, in front of them.
        extra.clouds = [0, 1, 2].map((j) => {
          const s = sprite(puffTex(), '#eef1f6');
          s.userData = { y: best * [0.34, 0.46, 0.28][j], at: [0.1, 0.55, 0.85][j], speed: [1, 0.7, 1.25][j], w: best * [1.1, 0.8, 0.95][j] };
          M.add(s);
          return s;
        });
        // Out at the front edge of the terrain, where nothing is taller.
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        extra.cloudZ = m.geometry.boundingBox.max.z * 0.9;
        extra.cloudX = px;
      } else {
        // The summit plume, streaming off downwind.
        const s = sprite(plumeTex(), '#ffffff');
        s.center.set(0.03, 0.5);
        s.position.set(px, best * 0.985, pz);
        M.add((extra.plume = s));
      }
    }
    if (id === 'esb' || id === 'burj') {
      // The red aviation light on the mast.
      const s = sprite(beaconTex(), '#ffffff', T.AdditiveBlending);
      s.position.set(0, top * 0.995, 0);
      M.add((extra.beacon = s));
    }
    if (id === 'bigben') {
      // Chime rings spreading out from the clock, always facing the viewer.
      extra.rings = [0, 1].map(() => {
        const r = sprite(ringTex(), '#ffffff', T.AdditiveBlending);
        r.position.y = 63.4;
        M.add(r);
        return r;
      });
    }
    if (id === 'bus') extra.wheels = m.parent.children.filter((o) => o.name === 'wheel');
  }

  function rest() {
    M.position.set(0, baseY, 0);
    M.rotation.set(0, rotY, 0);
    if (kind === 'pop') M.scale.setScalar(1);
    if (mesh) { mesh.position.set(0, 0, 0); mesh.quaternion.identity(); }
    if (cut) { cut.plane.constant = 1e9; cut.u.uGlow.value = 0; }
    if (L.obj) L.obj.position.x = 0;
  }

  function find() {
    if (mesh) return;
    const m = M.getObjectByName('model');
    if (m && m.geometry) onMesh(m);
  }

  return {
    // True once the model has loaded, so its entrance is not spent on an
    // empty plinth.
    ready() {
      find();
      return !!mesh;
    },
    // age: seconds since the landmark started to arrive, or -1 while it goes.
    step(t, age) {
      find();
      // The plinth and its shadow come up first.
      const k = age < 0 || reduce ? 1 : outCubic(clamp01(age / PLINTH));
      if (L.foot) {
        L.foot.visible = k > 0.002;
        L.foot.scale.y = L.footSY * Math.max(k, 0.002);
      }
      if (L.shade) {
        L.shade.visible = k > 0.002;
        L.shade.scale.set(L.shadeS[0] * Math.max(k, 0.002), L.shadeS[1] * Math.max(k, 0.002), 1);
      }
      if (age < 0 || reduce) {
        // Gone or going, or reduced motion: the finished pose, held still.
        rest();
        idle(reduce ? 0 : t, 1e5);
        return FULL;
      }
      const a = age - DELAY;
      let settled = 0; // seconds since the arrival finished
      // How much of its height is up (labels ride on it), and how far its
      // label has faded in.
      let rise = 1, shown = 1;
      if (kind === 'build') {
        const dur = BUILD_TIME[id] ?? 1.3;
        const p = clamp01(a / dur);
        if (cut) {
          const k = inOutCubic(p);
          cut.plane.constant = p >= 1 ? 1e9 : L.lift + (top * 1.03 + 0.002 * h) * k - 0.001 * h;
          cut.u.uCut.value = cut.plane.constant;
          cut.u.uBand.value = top * 0.05;
          cut.u.uGlow.value = p >= 1 ? 0 : Math.min(1, (1 - p) * 8) * Math.min(1, p * 12);
        }
        rise = Math.min(1, inOutCubic(p) * 1.03);
        shown = clamp01(p * 4);
        settled = a - dur;
      } else if (kind === 'tumble' || kind === 'drop') {
        const dur = kind === 'tumble' ? 1.0 : 0.8;
        const p = clamp01(a / dur);
        const H0 = kind === 'tumble' ? 7 * h : 0.6 * h;
        M.position.y = baseY + H0 * (1 - outBounce(p));
        shown = clamp01(p * 2);
        if (kind === 'tumble' && mesh) {
          // Rolls about its own centre, landing on the face it started on.
          const s = 1 - outCubic(p);
          mesh.quaternion.setFromEuler(new T.Euler(s * Math.PI * 3, 0, s * Math.PI * 2));
          const c = new T.Vector3(0, top / 2, 0);
          mesh.position.copy(c).sub(c.clone().applyQuaternion(mesh.quaternion));
        }
        settled = a - dur;
        // A knock on landing that rings down.
        const A = kind === 'drop' && settled > 0 ? (id === 'pin' ? 0.12 : 0.05) : 0;
        M.rotation.z = A * Math.exp(-3.4 * settled) * Math.sin(14 * settled);
      } else if (kind === 'pop') {
        const p = clamp01(a / 0.55);
        M.scale.setScalar(Math.max(0.001, outBack(p)));
        rise = Math.min(1, outBack(p));
        shown = clamp01(p * 2);
        settled = a - 0.55;
      } else if (kind === 'drive') {
        // The bus comes 10 m; anything else a little over twice its height.
        const dur = 1.8, D = L.d.custom ? 2.3 * h : 10;
        const p = clamp01(a / dur);
        const s = outCubic(p);
        const left = D * (1 - s);
        // It comes on from behind its own tail, front first.
        M.position.set(left * Math.cos(rotY), baseY, -left * Math.sin(rotY));
        // The nose dips as it brakes and rocks back when it stops.
        const tb = a - dur;
        let pitch = 0.035 * Math.sin(Math.PI * clamp01((p - 0.35) / 0.65)) * (p < 1 ? 1 : 0);
        if (tb > 0) pitch = -0.018 * Math.exp(-4.5 * tb) * Math.sin(11 * tb);
        M.rotation.set(0, rotY, pitch);
        if (extra.wheels) for (const w of extra.wheels) w.rotation.z = (D * s) / w.userData.r;
        shown = clamp01(p * 1.6);
        settled = tb;
      } else if (kind === 'fly' && L.obj) {
        const p = clamp01(a / 1.7);
        L.obj.position.x = -5 * 76.3 * L.sc * (1 - outCubic(p));
        shown = clamp01(p * 2);
        settled = a - 1.7;
      } else settled = a - 0.85;
      idle(t, settled);
      return { rise, shown };
    },
  };

  // What each landmark does once it has arrived (settled: seconds since).
  function idle(t, settled) {
    const on = settled >= 0;
    if (id === 'phone') {
      const s = M.getObjectByName('screen');
      if (s) {
        // The screen wakes once the phone lands, with a brief flash.
        const w = settled < 0 ? 0 : clamp01(settled / 0.35);
        s.material.color.setScalar(w);
        s.material.emissiveIntensity = 0.73 * w + 0.6 * Math.sin(Math.PI * w) * (settled < 0.6 ? 1 : 0);
      }
    }
    if (id === 'person' && mesh) {
      // He turns to the stack once he is whole, then keeps a slight sway.
      const k = on ? inOutCubic(clamp01(settled / 1.6)) : 0;
      M.rotation.y = rotY + 0.45 * k + (on && settled < 1e4 ? 0.02 * Math.sin(t * 0.6 + phase) * k : 0);
    }
    if (id === 'pisa' && mesh && extra.leanAxis) {
      // Built straight, then it settles into its lean, a little past and back.
      const k = on ? outBack(clamp01(settled / 1.1), 2.6) : 0;
      mesh.quaternion.setFromAxisAngle(extra.leanAxis, -extra.lean * (1 - k));
    }
    if (id === 'bigben' && extra.rings) {
      // Two rings every five seconds, as if the bell had struck.
      extra.rings.forEach((r, j) => {
        const c = on && settled < 1e4 ? (settled - j * 0.45) % 5 : -1;
        const u = c >= 0 && c < 2.2 ? c / 2.2 : -1;
        r.visible = u >= 0;
        if (u < 0) return;
        r.scale.setScalar(14 + 46 * outCubic(u));
        r.material.opacity = 0.8 * (1 - u) ** 1.5;
      });
    }
    if (extra.beacon) {
      const c = (t + phase) % 1.6;
      extra.beacon.material.opacity = on ? Math.exp(-(((c - 0.1) / 0.07) ** 2)) + 0.15 : 0;
      extra.beacon.scale.setScalar(top * (id === 'burj' ? 0.05 : 0.07));
    }
    if (extra.clouds) {
      // Each drifts across about 14 km and wraps, fading at the ends.
      const span = extra.peak.y * 3.8;
      for (const c of extra.clouds) {
        const u = (c.userData.at + (t * 0.012 * c.userData.speed)) % 1;
        c.position.set(extra.cloudX - span / 2 + u * span, c.userData.y, extra.cloudZ);
        c.scale.set(c.userData.w, c.userData.w * 0.2, 1);
        c.material.opacity = on ? 0.5 * Math.sin(Math.PI * u) ** 0.6 * clamp01(settled / 1.5) : 0;
      }
    }
    if (extra.plume) {
      const b = 1 + 0.06 * Math.sin(t * 0.7 + phase);
      extra.plume.scale.set(extra.peak.y * 0.7 * b, extra.peak.y * 0.09, 1);
      extra.plume.material.opacity = on ? (0.75 + 0.15 * Math.sin(t * 1.3)) * clamp01(settled / 1.5) : 0;
    }
    if (kind === 'fly' && L.obj) {
      // A slow bank and a little rise and fall.
      if (extra.rx === undefined) { extra.rx = L.obj.rotation.x; extra.oy = L.obj.position.y; }
      L.obj.rotation.x = extra.rx + (on ? 0.05 * Math.sin(t * 0.55 + phase) : 0);
      L.obj.position.y = extra.oy + (on ? 76.3 * L.sc * 0.06 * Math.sin(t * 0.8 + phase) : 0);
    }
  }
}
