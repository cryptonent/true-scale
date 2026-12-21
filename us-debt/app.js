import * as THREE from 'three';
import { build } from './objects.js';
import { finishModel, baseplate } from './fittings.js';
import { pad } from './detail.js';
import { topOf } from './mint.js';
import { studioEnv } from './studio.js';
import { column, unitGeometry, reeded } from './stack.js';
import { backdrop } from './sky.js';
import { makeLife } from './life.js';
import { loadFirst, loading } from './meshes.js';
import { loadScene, fmt } from './scene.js';
import { creditsHtml, scaleNote } from './library.js';

// ---------------------------------------------------------------- the scene

// Everything the page says and shows comes from a scene file,
// scenes/<name>.js, picked with ?scene=<name> (see docs/scene-format.md).
const S = await loadScene();
// The unit that is stacked: r is half its width, t its thickness, a its
// depth over its width.
const U = S.unit;
// Sizes in this file were set for a coin 24.26 mm across. Distances that
// frame the unit up close grow with the unit.
const K = U.r / 0.01213;
const LANDMARKS = S.landmarks;
const SERIES = [...S.series];
// ?film records the tour as a video (tools/record.mjs). film.js runs the
// clock; the scene's film settings pick the series shown and the pace.
const FILM = S.film;
window.FILM = FILM;
if (FILM && !SERIES.includes(FILM.series)) SERIES.unshift(FILM.series);
const MIN_LOG = Math.log10(S.input.min);
const MAX_LOG = Math.log10(S.input.max);

const nice = (v) => {
  const p = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};
const tradeAt = (s) => Math.min(S.input.max, Math.max(S.input.min, nice(10 ** (MIN_LOG + ((MAX_LOG - MIN_LOG) * s) / 1000))));
const sliderAt = (t) => ((Math.log10(t) - MIN_LOG) / (MAX_LOG - MIN_LOG)) * 1000;
const len = fmt.len;
const tradeFmt = S.input.format;
const coinsFmt = fmt.num;
const near = (h) => {
  let i = 0;
  while (i < LANDMARKS.length && LANDMARKS[i].h <= h) i++;
  const lo = LANDMARKS[i - 1];
  const hi = LANDMARKS[i];
  if (lo && h / lo.h < 1.15) return 'about ' + lo.ref;
  if (hi && hi.h / h < 1.15) return 'nearly ' + hi.ref;
  if (lo && hi) return `between ${lo.ref} and ${hi.ref}`;
  if (hi) return 'shorter than ' + hi.ref;
  return (lo.kind === 'orbit' ? 'higher than ' : 'taller than ') + lo.ref;
};
// What every text function in the scene is handed: one series at one
// slider value, n units tall.
function ctx(w, x, n) {
  const ap = w.approx ? '~' : '';
  const h = n * U.t;
  const c = { series: w, name: w.name, note: w.note, plural: !!w.plural, approx: ap, x, input: tradeFmt(x), n, count: ap + coinsFmt(n), value: ap + S.text.value(n, w), h, height: len(h), near: near(h) };
  c.line = S.text.line(c);
  return c;
}

// ---------------------------------------------------------------- page

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
function fillPage() {
  document.title = S.title;
  document.querySelector('meta[name=description]').content = S.description ?? S.intro;
  const brand = $('brand');
  if (S.brand) {
    brand.href = S.brand.href ?? '#';
    brand.setAttribute('aria-label', S.brand.label ?? '');
    if (S.brand.svg) brand.innerHTML = S.brand.svg;
    else brand.textContent = S.brand.label ?? '';
  } else brand.remove();
  // *word* in the heading is set in the accent colour.
  $('heading').innerHTML = esc(S.heading).replace(/\*(.+?)\*/g, '<em>$1</em>');
  $('intro').textContent = S.intro;
  $('tradeLabel').textContent = S.input.label;
  $('trade').setAttribute('aria-label', S.input.label);
  // Ticks at round powers of ten, at most seven, plus both ends. When they
  // fall evenly from end to end they are spaced by the row itself; otherwise
  // each sits where its value is on the slider.
  const span = MAX_LOG - MIN_LOG;
  const every = Math.max(1, Math.ceil(span / 6));
  const at = [MIN_LOG];
  // Each one clear of the end labels on the narrowest slider (about 300 px,
  // a character about 6 px).
  const CH = 6.2 / 300;
  const wide = (x) => S.input.tick(x).length * CH;
  for (let k = Math.ceil(MIN_LOG); k < MAX_LOG; k++) {
    if ((k - Math.ceil(MIN_LOG)) % every) continue;
    const f = (k - MIN_LOG) / span;
    const half = wide(10 ** k) / 2 + CH;
    if (f >= wide(S.input.min) + half && 1 - f >= wide(S.input.max) + half) at.push(k);
  }
  at.push(MAX_LOG);
  const even = at.every((v, i) => Math.abs(v - (MIN_LOG + (span * i) / (at.length - 1))) < 1e-6);
  $('ticks').classList.toggle('placed', !even);
  $('ticks').innerHTML = at
    .map((v, i) => {
      const pos = even ? '' : ` style="left:${(((v - MIN_LOG) / span) * 100).toFixed(2)}%;transform:translateX(${i === 0 ? 0 : i === at.length - 1 ? -100 : -50}%)"`;
      return `<span${pos}>${esc(S.input.tick(i === 0 ? S.input.min : i === at.length - 1 ? S.input.max : nice(10 ** v)))}</span>`;
    })
    .join('');
  $('allHead').innerHTML = [...S.table.head, 'Stack height', 'About as tall as'].map((h) => `<th>${esc(h)}</th>`).join('');
  $('pinOne').textContent = S.single.label;
  if (S.finale) {
    $('pinFinale').querySelector('b').textContent = S.finale.title;
    $('pinFinale').querySelector('span').textContent = S.finale.sub;
  }
  // Only what the stack can come near is ever on screen, so only that is
  // described and credited.
  const top = Math.max(...SERIES.map((w) => w.count(S.input.max))) * U.t;
  const seen = LANDMARKS.filter((d) => d.h <= top * 2.5);
  const credits = creditsHtml(seen);
  $('fine').innerHTML = [...S.fine, scaleNote(U, seen), credits].filter(Boolean).map((t) => `<p>${t}</p>`).join('');
  if (S.footer) $('footer').innerHTML = S.footer;
  else $('footer').remove();
  if (FILM) {
    const card = document.createElement('div');
    card.id = 'card';
    card.setAttribute('aria-hidden', 'true');
    const c = FILM.card;
    const logo = c.logo !== false && S.brand?.svg ? `<div class="logo" data-at="0.15">${S.brand.svg}</div>` : '';
    const plain = credits.replace(/<[^>]+>/g, '');
    card.innerHTML = `${logo}<h2 data-at="0.4">${esc(c.title ?? S.title)}</h2>${c.url ? `<div class="url" data-at="0.6">${esc(c.url)}</div>` : ''}<p class="fine" data-at="0.75" data-o="0.72">${(c.fine ?? []).map((t) => `<span>${t}</span>`).join('')}${plain ? `<span class="credits">${esc(plain)}</span>` : ''}</p>`;
    $('stage').append(card);
  }
  document.documentElement.classList.remove('wait');
}
fillPage();

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { s: sliderAt(S.input.start), wallet: FILM ? FILM.series.id : SERIES[0].id };
let trade = tradeAt(state.s);
let targetH = SERIES[0].count(trade) * U.t;
const wal = () => SERIES.find((w) => w.id === state.wallet);

const slider = $('trade');
const playBtn = $('play');
$('chips').innerHTML = SERIES.map(
  (w) => `<button type="button" data-w="${esc(w.id)}" aria-pressed="false">${esc(w.name)}</button>`,
).join('');
if (SERIES.length < 2) $('chips').hidden = true;
playBtn.textContent = `Play from ${S.input.short(S.input.min)}`;

function updatePage() {
  trade = tradeAt(state.s);
  const w = wal();
  const c = ctx(w, trade, w.count(trade));
  targetH = c.h;
  $('tradeOut').textContent = c.input;
  slider.setAttribute('aria-valuetext', c.input);
  $('live').textContent = S.text.say(c);
  for (const b of document.querySelectorAll('#chips button')) b.setAttribute('aria-pressed', String(b.dataset.w === w.id));
  $('allTitle').textContent = S.table.title(c);
  const one = S.table.single;
  $('allRows').innerHTML =
    (one ? `<tr class="us"><td>${one[0]}</td><td>${one[1] ?? ''}</td>${S.table.value ? `<td>${S.text.value(1, w)}</td>` : ''}<td>1</td><td>${len(U.t)}</td><td>one ${esc(U.one)}</td></tr>` : '') +
    SERIES.map((x) => {
      const r = ctx(x, trade, x.count(trade));
      return `<tr><td>${x.name}</td><td>${x.note}</td>${S.table.value ? `<td>${r.value}</td>` : ''}<td>${r.count}</td><td>${r.height}</td><td>${S.table.compare(r)}</td></tr>`;
    }).join('');
  window.claude?.hot?.snapshot?.(() => ({ s: state.s, w: state.wallet }));
}

// ---------------------------------------------------------------- tour

// The tour climbs the slider from bottom to top, stopping as the stack passes
// each landmark. At the top the camera falls back down the stack to the
// single unit, which lights up (when the scene has a finale).
const HOLD_TOP = 1.3;
const FALL = 2.1;
let tour = null;
const fin = { phase: 'off', t0: 0, from: null };
// Bumped when the tour starts, so every landmark makes its entrance again.
let shows = 0;
// The smallest slider value where the series reaches n units, found by
// halving the range (count only ever grows with x).
function xFor(w, n) {
  let lo = MIN_LOG, hi = MAX_LOG;
  if (w.count(10 ** hi) < n) return Infinity;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (w.count(10 ** m) >= n) hi = m;
    else lo = m;
  }
  return 10 ** hi;
}
function tourKeys(w) {
  const keys = [S.input.min];
  for (const d of LANDMARKS) {
    if (FILM?.stops && !FILM.stops.includes(d.id)) continue;
    const t = xFor(w, (d.h / U.t) * 1.12);
    if (t > S.input.min * 1.3 && t < S.input.max * 0.85) keys.push(t);
  }
  keys.push(S.input.max);
  return keys;
}
function setPlay(on) {
  playBtn.textContent = on ? 'Stop' : `Play from ${S.input.short(S.input.min)}`;
  playBtn.setAttribute('aria-pressed', String(on));
}
function stopTour() {
  tour = null;
  fin.phase = 'off';
  setPlay(false);
}
playBtn.addEventListener('click', () => {
  if (tour || fin.phase === 'hold' || fin.phase === 'fall') return stopTour();
  fin.phase = 'off';
  tour = { keys: tourKeys(wal()), t0: performance.now() + (FILM?.lead ?? 1200) };
  shows++;
  state.s = 0;
  slider.value = 0;
  updatePage();
  setPlay(true);
});
function stepTour(now) {
  if (!tour) return;
  const MOVE = reduce ? 0.2 : FILM?.move ?? 1.25;
  const HOLD = reduce ? 1.6 : FILM?.hold ?? 0.85;
  const el = (now - tour.t0) / 1000;
  if (el < 0) return;
  const i = Math.floor(el / (MOVE + HOLD));
  if (i >= tour.keys.length - 1) {
    tour = null;
    state.s = 1000;
    slider.value = 1000;
    updatePage();
    if (!S.finale) return setPlay(false);
    fin.phase = 'hold';
    fin.t0 = now;
    return;
  }
  const k = Math.min(1, (el - i * (MOVE + HOLD)) / MOVE);
  const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  const la = Math.log10(tour.keys[i]);
  const lb = Math.log10(tour.keys[i + 1]);
  state.s = Math.min(1000, sliderAt(10 ** (la + (lb - la) * e)));
  slider.value = state.s;
  updatePage();
}

slider.addEventListener('input', () => {
  if (tour || fin.phase !== 'off') stopTour();
  state.s = Number(slider.value);
  updatePage();
});
$('chips').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-w]');
  if (!b) return;
  if (tour || fin.phase !== 'off') stopTour();
  state.wallet = b.dataset.w;
  updatePage();
});

function boot(data) {
  if (data && typeof data.s === 'number') state.s = Math.min(1000, Math.max(0, data.s));
  if (data && SERIES.some((w) => w.id === data.w)) state.wallet = data.w;
  slider.value = state.s;
  updatePage();
  try {
    startScene();
    // For tools/check.mjs and tools/record.mjs.
    window.TRUESCALE = {
      scene: S.name,
      ready: () => loading.done === loading.total,
      // Moves the slider to x (and to a series, by id).
      set(x, series) {
        if (tour || fin.phase !== 'off') stopTour();
        if (series && SERIES.some((w) => w.id === series)) state.wallet = series;
        state.s = Math.min(1000, Math.max(0, sliderAt(x)));
        slider.value = state.s;
        updatePage();
        return trade;
      },
      play: () => playBtn.click(),
      playing: () => !!tour || fin.phase === 'hold' || fin.phase === 'fall',
      series: () => SERIES.map((w) => w.id),
      start: () => S.input.start,
      // Where the stack passes each landmark the scene brought, per series.
      passes: (series) => {
        const w = SERIES.find((s) => s.id === series) ?? wal();
        return LANDMARKS.filter((d) => d.custom).map((d) => ({ id: d.id, x: xFor(w, d.h / U.t) })).filter((p) => Number.isFinite(p.x));
      },
      page: () => ({ table: [...document.querySelectorAll('#allHead th, #allRows tr')].map((r) => r.textContent.trim().replace(/\s+/g, ' ')), fine: $('fine').innerText }),
      text: () => ({ kicker: $('hudK').textContent, value: $('hudFee').textContent, line: $('hudSwap').textContent, times: $('hudX').textContent, height: $('pinTowerH').textContent, say: $('live').textContent }),
    };
  } catch (err) {
    console.error(err);
    $('stage').classList.add('nogl');
  }
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(boot);
else boot(hot?.data ?? {});

// ---------------------------------------------------------------- scene

function radialTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.25, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// Smoothstep over a range of sizes, spaced by ratio rather than by metres.
const lstep = (a, b, x) => sstep(Math.log(a), Math.log(b), Math.log(Math.max(x, 1e-9)));
const mix = (a, b, u) => a + (b - a) * u;
const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const easeInCubic = (t) => t * t * t;
// The fall eases in from the hold and brakes hard at the coin.
const fall = (() => {
  const n = 600;
  const speed = (u) => {
    const a = Math.min(1, u / 0.4);
    const b = Math.min(1, (1 - u) / 0.24);
    return a * a * (3 - 2 * a) * b * b * (3 - 2 * b);
  };
  const acc = [0];
  for (let i = 1; i <= n; i++) acc.push(acc[i - 1] + speed((i - 0.5) / n));
  return (u) => {
    const x = Math.min(1, Math.max(0, u)) * n;
    const i = Math.min(n - 1, Math.floor(x));
    return mix(acc[i], acc[i + 1], x - i) / acc[n];
  };
})();

// The ground: dark lacquer engraved with rings at every doubling of the
// distance from the stack, so the pattern reads the same at every scale.
function deck() {
  const uniforms = { uUnit: { value: 1 }, uEdge: { value: 2 }, uAlpha: { value: 1 }, uInk: { value: 1 } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        varying vec2 vW;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying vec2 vW; uniform float uUnit, uEdge, uAlpha, uInk;
        float stroke(float v, float width){
          float aa = max(fwidth(v), .0001);
          float d = abs(fract(v + .5) - .5);
          return (1. - smoothstep(.0, aa * width, d)) * (1. - smoothstep(.17, .55, aa));
        }
        void main(){
          #include <logdepthbuf_fragment>
          vec2 xy = vec2(vW.x, -vW.y) / uUnit;
          float d = length(xy);
          float sheen = exp(-abs(xy.x + .21) * 4.3 - abs(xy.y) * 2.2);
          float glow = exp(-abs(xy.y) * 7.) * (.22 + .45 * exp(-abs(xy.x) * 12.));
          vec3 base = vec3(.043, .053, .094) + vec3(.13, .109, .085) * sheen + vec3(.31, .129, .044) * glow;
          base += vec3(.17, .15, .12) * smoothstep(.35, 1., xy.y) * exp(-d * .8);
          float scale = log2(max(.00001, d * uUnit));
          float phi = atan(xy.y, xy.x) / 6.283185;
          float marks = stroke(scale, 1.65) + .48 * stroke(scale - .029, 1.2);
          float ticks = stroke(phi * 120., 1.1) * (1. - smoothstep(.025, .13, abs(fract(scale + .5) - .5)));
          float spokes = stroke(phi * 16., 1.05);
          float ink = smoothstep(.03, .22, d) * exp(-d * 1.5) * uInk;
          base += ink * (vec3(.65, .46, .24) * (marks * .74 + ticks * .56) + vec3(.16, .22, .32) * spokes * .52);
          base += .012 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.545);
          float a = uAlpha * (1. - smoothstep(.0, uEdge, xy.y)) * (1. - smoothstep(6., 9., abs(xy.x)));
          gl_FragColor = vec4(base, a);
        }`,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.frustumCulled = false;
  return { mesh: m, uniforms };
}

function startScene() {
  const stage = $('stage');
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  // The key light casts soft shadows. The map is drawn once a frame, for the
  // main view, and the close-up window reuses it.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // Buildings rise out of their plinths behind a clipping plane (life.js).
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);

  const VFOV = 24;
  const camera = new THREE.PerspectiveCamera(VFOV, 1, 0.001, 1000);

  // Lights are directional, so they work the same at every scale.
  const key = new THREE.DirectionalLight('#ffe8ce', 3.7);
  key.position.set(-1.9, 2.5, 0.83);
  const keyDir = key.position.clone().normalize();
  const SHADOW_MAP = 2048;
  key.castShadow = true;
  key.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
  key.shadow.radius = 3;
  key.shadow.bias = -0.0003;
  const rim = new THREE.DirectionalLight('#ffb364', 3.4);
  rim.position.set(1.4, 1.6, -2.2);
  const fill = new THREE.HemisphereLight('#c1e1ff', '#ffe3b5', 0.6);
  scene.add(key, key.target, rim, fill);
  const rimLow = new THREE.Color('#ffb364');
  const rimHigh = new THREE.Color('#9fc9ff');

  const sky = backdrop(scene);
  const ground = deck();
  scene.add(ground.mesh);

  // The stack of units, with the top unit's face on top.
  const stack = column(U);
  scene.add(stack.mesh);
  const topFace = topOf(U);
  scene.add(topFace);
  const shadow = pad();
  scene.add(shadow);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(255,246,214,1)', 'rgba(255,170,60,0.5)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  scene.add(glow);
  const gold = new THREE.Color(U.color);
  const spent = new THREE.Color('#34312f');

  // Loose coins that land on the top while the stack grows.
  const MAX_LOOSE = 40;
  const loose = new THREE.InstancedMesh(stack.geo, stack.mat, MAX_LOOSE);
  loose.frustumCulled = false;
  scene.add(loose);
  const drops = [];
  const dummy = new THREE.Object3D();

  // The single unit beside the stack, always at its true size, lying flat
  // and turning slowly in place.
  const coin = U.shape === 'coin';
  const hero = new THREE.Group();
  const coinMat = new THREE.MeshStandardMaterial({
    color: S.single.color,
    metalness: coin ? 0.72 : U.metal,
    roughness: coin ? 0.24 : U.rough,
    emissive: coin ? '#ff9b1f' : S.single.color,
    emissiveIntensity: 0.3,
  });
  if (coin) reeded(coinMat);
  const coinBody = new THREE.Mesh(unitGeometry(U.shape, U.a), coinMat);
  const coinFace = topOf(U);
  // A coin's face is warmer than the stack's and glows faintly.
  const faceDisk = coinFace.children[0];
  if (coin && faceDisk) {
    faceDisk.material = faceDisk.material.clone();
    faceDisk.material.color.set('#ffc35c');
    faceDisk.material.metalness = 0.68;
    faceDisk.material.roughness = 0.3;
    faceDisk.material.emissive.set('#7a3a00');
    faceDisk.material.emissiveMap = faceDisk.material.map;
    faceDisk.material.emissiveIntensity = 0.35;
  }
  hero.add(coinBody, coinFace);
  scene.add(hero);
  const coinShadow = pad();
  scene.add(coinShadow);
  const coinGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture('rgba(255,250,222,1)', 'rgba(253,190,63,0.6)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  scene.add(coinGlow);

  // Landmarks line up on both sides and stay up once the stack passes them,
  // so the earlier ones shrink into the distance as it keeps growing.
  const labelsEl = $('labels');
  const reach = { '-1': U.r * 3 + 0.007 * K, '1': U.r };
  // Clear space between a landmark and whatever stands inside it, as a share
  // of its own height or the stack's, whichever is taller, so the gap holds
  // steady on screen as the camera pulls back.
  const GAP = 0.45;
  // The next landmark joins the scene once the stack is this close to it,
  // so a much taller one never sets the zoom.
  const NEAR = 2.5;
  const lms = LANDMARKS.map((d, i) => {
    const side = i % 2 ? 1 : -1;
    const orbit = d.kind === 'orbit';
    const air = d.kind === 'altitude' || orbit;
    const mountain = d.kind === 'mountain';
    let model;
    let lift = 0;
    // Half the plinth's width: what spacing and framing go by, since the
    // soft shade under it runs three times wider.
    let pw = 0;
    let foot = null, footSY = 0, shade = null;
    const outer = new THREE.Group();
    if (mountain) {
      // The terrain is true size across and in height. Front to back it is
      // pressed to a third, so its foot stays behind the stack and the camera
      // rather than sweeping across the bottom of the frame.
      model = d.build();
      model.scale.z = 0.32;
      outer.add(model);
    } else {
      model = build(d).g;
      if (!d.baked) finishModel(d.id, model);
      model.rotation.y = air ? (side > 0 ? Math.PI + 0.45 : -0.45) : d.rotY || 0;
      model.traverse((o) => {
        if (o.isMesh && o.name !== 'trail') o.receiveShadow = true;
      });
      outer.add(model);
      if (!air) {
        // A low display plinth under each object, sized to its footprint.
        model.updateMatrixWorld(true);
        const fb = new THREE.Box3().setFromObject(model);
        const rx = Math.max(-fb.min.x, fb.max.x) * 1.16;
        const rz = Math.max(-fb.min.z, fb.max.z) * 1.16;
        const r = Math.max(rx, rz);
        const elong = d.id === 'bus' || (d.custom && Math.max(rx, rz) > 1.8 * Math.min(rx, rz));
        pw = elong ? rx : r;
        foot = baseplate(1);
        const sy = Math.min(0.35 * (elong ? Math.min(rx, rz) : r), 0.1 * d.h);
        footSY = sy;
        foot.scale.set(elong ? rx : r, sy, elong ? rz : r);
        foot.position.y = 0.0955 * sy;
        lift = 0.0985 * sy;
        model.position.y = lift;
        shade = pad();
        shade.scale.set((elong ? rx : r) * 3.15, (elong ? rz : r) * 2.56, 1);
        shade.position.y = 0.0004 * r;
        foot.traverse((o) => o.isMesh && (o.receiveShadow = true));
        outer.add(foot, shade);
      }
    }
    outer.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(outer);
    let hw = Math.max(-box.min.x, box.max.x);
    let front = Math.max(box.max.z, 0);
    let obstacle = box.clone();
    let x0;
    if (air) {
      hw = 0;
      front = 0;
      x0 = side * d.h * 0.3;
    } else {
      if (mountain) {
        // True-size terrain: its foot runs out for kilometres, so the peak
        // sits a whole foot away from the stack, and the frame takes in the
        // peak and its upper slopes.
        x0 = side * (reach[side] + hw);
        reach[side] = Math.abs(x0) + hw * 0.4;
        pw = hw;
        hw *= 0.42;
        obstacle = new THREE.Box3(new THREE.Vector3(-hw * 0.4, d.h * 0.7, 0), new THREE.Vector3(hw * 0.4, d.h, 0));
      } else {
        hw = pw;
        x0 = side * (reach[side] + d.h * GAP + 0.006 + hw);
        reach[side] = Math.abs(x0) + hw;
      }
    }
    outer.position.x = x0;
    outer.visible = false;
    outer.scale.y = 0.0001;
    scene.add(outer);
    const pin = document.createElement('div');
    pin.className = 'pin lm';
    const name = document.createElement('b');
    name.textContent = d.name;
    const h = document.createElement('span');
    h.textContent = d.label;
    pin.append(name, h);
    labelsEl.append(pin);
    const obj = model.getObjectByName?.('obj');
    const trail = model.getObjectByName?.('trail');
    const L = { d, i, outer, model, foot, footSY, shade, shadeS: shade && [shade.scale.x, shade.scale.y], rise: 1, shown: 1, side, air, orbit, mountain, hw, pw, front, obstacle, obj, trail, x0, xc: x0, xt: x0, out: 0.45, xAir: x0, sc: 1, v: 0, from: 0, to: 0, t0: 0, pin, w: 0, h: 0, lift };
    L.life = makeLife(L, reduce);
    return L;
  });

  // Far away the stack and the coin are drawn wider than true, so
  // everything beside the stack moves out by that much.
  let shiftL = 0, shiftR = 0;
  function place(coinX, coinZ) {
    for (const L of lms) L.outer.position.x = L.air ? L.xAir : L.xc + (L.side < 0 ? -shiftL : shiftR);
    hero.position.set(coinX, 0, coinZ);
  }

  // Close-up of the Aurus coin and the foot of the stack at true size, drawn
  // into its own corner of the canvas so it matches the main view exactly.
  const pipCam = new THREE.PerspectiveCamera(30, 1, 0.004 * K, 60 * K);
  const pipTan = Math.tan((30 * Math.PI) / 360);
  const PIP_RUN = 0.096 * K;
  const PIP_LIFT = 0.06 * K;
  const PIP_D = Math.hypot(PIP_RUN, PIP_LIFT + 0.009 * K);
  const pipEls = [$('pip'), $('pipTop')];
  const pipNow = () => pipEls.find((e) => e.offsetWidth > 0) || pipEls[0];
  const pipX = pipEls.map((e) => e.querySelector('i'));
  const magEl = $('mag');
  let pipOn = false;
  let shownMag = '';
  let lastTag = null;
  // Metres per pixel where the camera is heading. Spacing that is set in
  // pixels (the height tag's room, the stack drawn wider far away) goes by
  // this, not by the camera's current zoom: sized by the current zoom, a
  // zoomed-out frame keeps itself zoomed out and takes seconds to come back.
  let aimPerPx = 0;
  let loadAt = -1;
  const magFmt = (m) => {
    const p = 10 ** Math.max(0, Math.floor(Math.log10(m)) - 1);
    const v = m < 10 ? Math.round(m * 10) / 10 : Math.round(m / p) * p;
    return (v >= 1e6 ? fmt.words(v) : v.toLocaleString('en-US')) + '\u00d7';
  };

  const towerPin = $('pinTower');
  const aurusPin = $('pinOne');
  const finalePin = $('pinFinale');
  const dim = $('dim');
  const ringEl = $('ring');
  const pulseEl = $('pulse');
  const altEl = $('alt');
  const measEl = $('meas');
  const measDot = $('measDot');
  const leadEl = $('lead');
  const leadDot = $('leadDot');
  const panelEl = $('panel');
  const topEl = document.querySelector('.topbar');
  const hudEl = $('hud');
  const hudK = $('hudK');
  const hudFee = $('hudFee');
  const hudSwap = $('hudSwap');
  const hudX = $('hudX');
  const hudNote = $('hudNote');
  const pinTowerName = $('pinTowerName');
  const pinTowerH = $('pinTowerH');

  let W = 1, H = 1;
  // The big number stays on one line: past the room it has, it shrinks.
  let fitLen = -1;
  function fitFee(force) {
    const n = hudFee.textContent.length;
    if (n === fitLen && !force) return;
    fitLen = n;
    hudFee.style.setProperty('--fit', 1);
    const room = hudEl.clientWidth;
    const need = hudFee.scrollWidth;
    if (room > 0 && need > room) hudFee.style.setProperty('--fit', Math.max(0.4, (room / need) * 0.98).toFixed(3));
  }
  function resize() {
    fitFee(true);
    const r = stage.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 2 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    for (const L of lms) {
      L.w = L.pin.offsetWidth;
      L.h = L.pin.offsetHeight;
    }
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  let onScreen = true;
  new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(stage);

  const cam = { lF: Math.log(targetH * 3), rx: 0, lD: Math.log(targetH * 8), lH: Math.log(targetH) };
  let last = performance.now();
  let prevLH = cam.lH;
  let shownFee = null;
  let reveal = 0;
  const tmp = new THREE.Vector3();

  const corner = new THREE.Vector3();
  function screenBox(b, m) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m).project(camera);
      const sx = (corner.x * 0.5 + 0.5) * W;
      const sy = (-corner.y * 0.5 + 0.5) * H;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const band = new THREE.Box3();
  // Highest ground in each of 16 slices across a terrain mesh.
  function profileOf(geo) {
    const p = geo.attributes.position;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity;
    for (let i = 0; i < p.count; i++) {
      x0 = Math.min(x0, p.getX(i));
      x1 = Math.max(x1, p.getX(i));
      y0 = Math.min(y0, p.getY(i));
    }
    const top = new Array(16).fill(y0);
    for (let i = 0; i < p.count; i++) {
      const k = Math.min(15, Math.floor(((p.getX(i) - x0) / (x1 - x0)) * 16));
      top[k] = Math.max(top[k], p.getY(i));
    }
    return { x0, x1, y0, top };
  }
  const overlapArea = (a, b, m = 0) =>
    Math.max(0, Math.min(a.x + a.w + m, b.x + b.w) - Math.max(a.x - m, b.x)) * Math.max(0, Math.min(a.y + a.h + m, b.y + b.h) - Math.max(a.y - m, b.y));

  function project(x, y, z) {
    tmp.set(x, y, z).project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H, ok: tmp.z > -1 && tmp.z < 1 };
  }

  const tanV = Math.tan((VFOV * Math.PI) / 360);
  // Camera distance and frame for a box of the scene, leaving room for the
  // title above and the controls below.
  function fit(xmin, xmax, ymax, front, usable) {
    const F = Math.max(ymax * 1.12, 0.07 * K);
    const Ffull = F / usable;
    const halfW = (xmax - xmin) / 2 + F * 0.12;
    const D = Math.max(Ffull / (2 * tanV), halfW / (tanV * (W / H)), front + F * 0.7);
    return { lF: Math.log(Ffull), rx: (xmin + xmax) / 2 / Ffull, lD: Math.log(D), halfW };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // The first frame can carry a timestamp from before the scene was built.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!onScreen) return;
    stepTour(now);
    const t = now / 1000;

    // The finale: hold at the top, fall to the coin, then stay there.
    if (fin.phase === 'hold' && (now - fin.t0) / 1000 > HOLD_TOP) {
      fin.phase = 'fall';
      fin.t0 = now;
      fin.from = { lF: cam.lF, rx: cam.rx, lD: cam.lD };
    }
    let fallU = 0;
    if (fin.phase === 'fall') {
      fallU = (now - fin.t0) / 1000 / (reduce ? 0.01 : FALL);
      if (fallU >= 1) {
        fin.phase = 'land';
        fin.t0 = now;
        setPlay(false);
      }
    }
    const focus = fin.phase === 'fall' || fin.phase === 'land';
    const landed = fin.phase === 'land' ? (now - fin.t0) / 1000 : -1;
    const words = landed < 0 ? 0 : sstep(0.55, 0.85, landed);
    const kR = 1 - Math.exp(-dt * (reduce ? 30 : 5));
    reveal += ((landed >= 0 ? sstep(0.15, 0.85, landed) : 0) - reveal) * (landed >= 0 ? 1 : kR);
    const hideLabels = focus ? 1 : 0;

    // Stack height eases in log space, so a jump of six orders of magnitude
    // takes about as long as a small nudge.
    const kH = 1 - Math.exp(-dt * (reduce ? 30 : 3.4));
    cam.lH += (Math.log(Math.max(targetH, 1e-5)) - cam.lH) * kH;
    const Hd = Math.exp(cam.lH);
    const growing = (cam.lH - prevLH) / Math.max(dt, 1e-3);
    prevLH = cam.lH;

    // Every landmark the stack has passed stays up, plus the next one. Once
    // the camera lands on the coin they sink away and leave it alone. The
    // mountains go as the fall starts, so their feet do not fill the view on
    // the way down.
    let idx = 0;
    while (idx < lms.length && lms[idx].d.h <= Hd) idx++;
    // Models load nearest the trade size first, going by where the slider
    // is, not where the stack has eased to.
    let aim = 0;
    while (aim < lms.length && lms[aim].d.h <= targetH) aim++;
    if (aim !== loadAt) {
      loadAt = aim;
      loadFirst([...lms].sort((a, b) => Math.abs(a.i - aim + 0.5) - Math.abs(b.i - aim + 0.5) || a.i - b.i).map((L) => L.d.id));
    }
    for (const L of lms) {
      const gone = landed >= 0.05 || (L.mountain && (fin.phase === 'fall' || landed >= 0));
      const want = gone ? 0 : L.i < idx || (L.i === idx && (idx === 0 || L.d.h <= Hd * NEAR)) ? 1 : 0;
      if (want !== L.to) {
        L.from = L.v;
        L.to = want;
        L.t0 = now;
        // One far taller than where the stack is going goes at once: sinking
        // slowly, it would fill the screen as the camera dives past it.
        L.out = L.d.h > targetH * 12 ? 0.12 : 0.45;
      }
      const dur = reduce ? 0.01 : L.to ? 0.85 : L.out;
      const k = Math.min(1, (now - L.t0) / 1000 / dur);
      L.v = L.to ? L.from + (1 - L.from) * easeOutBack(k) : L.from * (1 - easeInCubic(k));
    }

    // Each side stands newest first: the landmark beside the stack is the
    // latest, and older ones step out past it to make room. The gap beside
    // the stack always fits its height tag.
    const kX = 1 - Math.exp(-dt * (reduce ? 30 : 4 * (FILM?.camera ?? 1)));
    const framed = [];
    for (const s of [-1, 1]) {
      let edge = s < 0 ? U.r * 3 + 0.007 : U.r;
      let first = true;
      for (let i = lms.length - 1; i >= 0; i--) {
        const L = lms[i];
        if (L.side !== s || (L.to !== 1 && L.v < 0.001)) continue;
        if (first && L.to === 1) framed.push(L);
        if (L.air) continue;
        const gap = L.mountain ? 0 : Math.max(GAP * Math.max(L.d.h, Hd), first ? 84 * aimPerPx : 0) + 0.006;
        const x = s * (edge + gap + L.pw);
        L.xt = x;
        // Slide by ratio, so a landmark pushed out kilometres comes back as
      // quickly as one a few centimetres out.
      L.xc = L.v < 0.001 ? x : s * Math.exp(Math.log(Math.abs(L.xc) || Math.abs(x)) + (Math.log(Math.abs(x)) - Math.log(Math.abs(L.xc) || Math.abs(x))) * kX);
        edge = Math.abs(L.xc) + L.pw;
        first = false;
      }
    }

    // Frame the stack, the coin and the newest landmark on each side: the
    // last one passed and the next one, or the one before if the next is
    // still out of reach.
    // The camera follows the stack as it grows rather than jumping ahead.
    const panelR = panelEl.getBoundingClientRect();
    const stageR = stage.getBoundingClientRect();
    const topR = topEl.getBoundingClientRect();
    const P = Math.max(0, Math.min(stageR.bottom - panelR.top + 70, H * 0.5));
    const T = Math.max(0, Math.min(topR.bottom - stageR.top + 56, H * 0.45));
    const usable = Math.max(0.3, 1 - (P + T) / H);
    const aimRv = Math.max(U.r, aimPerPx * Math.max(10, Math.min(H * 0.03, W * 0.036)));
    const aimL = aimRv + Math.max(0.007 * K, aimPerPx * 22) + 2 * U.r - (3 * U.r + 0.007 * K);
    const aimR = aimRv - U.r;
    let xmin = -(U.r * 3 + 0.007 * K) - aimL, xmax = U.r + aimR, ymax = Hd, front = 0.05;
    for (const L of framed) {
      // Framed where it is heading, so the camera goes straight to the
      // settled view and a landmark still sliding in arrives inside it.
      const x = L.air ? L.outer.position.x : L.xt + (L.side < 0 ? -aimL : aimR);
      if (L.mountain) {
        xmin = Math.min(xmin, x - L.hw * 0.5);
        xmax = Math.max(xmax, x + L.hw * 0.5);
        front = Math.max(front, L.front);
      } else if (L.air) {
        xmin = Math.min(xmin, x - L.d.h * 0.06 - 45 * L.sc);
        xmax = Math.max(xmax, x + L.d.h * 0.06 + 45 * L.sc);
      } else {
        xmin = Math.min(xmin, x - L.hw);
        xmax = Math.max(xmax, x + L.hw);
      }
      ymax = Math.max(ymax, L.d.h + L.lift);
    }
    // Keep the stack at least a fifth of the way in from either edge, even
    // when one side holds a whole mountain.
    xmin = Math.min(xmin, -xmax * 0.25);
    xmax = Math.max(xmax, -xmin * 0.25);
    const wide = fit(xmin, xmax, ymax, front, usable);
    // Up close on the coin and the foot of the stack, at true size.
    const close = fit(-(U.r * 3 + 0.007 * K) - U.r * 0.6, U.r * 1.6, 0.05 * K, 0.05 * K, usable);
    const goal = focus ? close : wide;
    aimPerPx = (2 * Math.exp(goal.lD) * tanV) / H;
    if (fin.phase === 'fall') {
      const k = reduce ? 1 : fall(fallU);
      cam.lF = mix(fin.from.lF, close.lF, k);
      cam.rx = mix(fin.from.rx, close.rx, k);
      cam.lD = mix(fin.from.lD, close.lD, k);
    } else {
      const kC = 1 - Math.exp(-dt * (reduce ? 30 : 2.6 * (FILM?.camera ?? 1)));
      cam.lF += (goal.lF - cam.lF) * kC;
      cam.rx += (goal.rx - cam.rx) * kC;
      cam.lD += (goal.lD - cam.lD) * kC;
      // The camera eases after the stack, so a fast scrub up would let the
      // stack run out of the top of the frame. It never frames less than the
      // stack as it stands.
      if (!focus) {
        const atLeast = Math.log((Math.max(Hd, 0.07 * K) * 1.12) / usable);
        if (cam.lF < atLeast) {
          cam.lD += atLeast - cam.lF;
          cam.lF = atLeast;
        }
        cam.lD = Math.max(cam.lD, atLeast - Math.log(2 * tanV));
      }
    }
    const Fs = Math.exp(cam.lF);
    const Ds = Math.exp(cam.lD);
    const cx = cam.rx * Fs;
    const Fv = Fs * usable;
    const lFv = Math.log(Fv);
    // When the width sets the distance, the frame is taller than the scene,
    // so the ground still goes just above the controls. The film has no
    // controls and centres the scene in the spare height instead.
    const V = Math.max(Fs, 2 * Ds * tanV);
    const Ty = V * (0.5 - P / H - (FILM ? usable * (1 - Fs / V) * 0.5 : 0));
    const yaw = 0.1 + (reduce ? 0 : 0.045 * Math.sin(t * 0.13));
    // Look down on the table-top scale so the coin shows its face, and level
    // out towards the horizon as the scene grows.
    const pitch = 0.055 + 0.3 * (1 - lstep(0.25, 12, Fs));
    camera.position.set(cx + Ds * Math.sin(yaw) * Math.cos(pitch), Ty + Ds * Math.sin(pitch), Ds * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(cx, Ty, 0);
    camera.near = Ds * 0.004;
    camera.far = Ds * 400;
    camera.updateProjectionMatrix();

    // The stack: true width up close, and at least a set number of pixels
    // wide far away, drawn as coins of the same proportions.
    const perPx = (2 * Ds * tanV) / H;
    const Rv = Math.max(U.r, perPx * Math.max(10, Math.min(H * 0.03, W * 0.036)));
    // The coin keeps a few pixels from the stack so its gold ring clears it.
    const gap = Math.max(0.007 * K, perPx * 22);
    const coinX = -(Rv + gap + U.r);
    const coinZ = U.r * 0.5;
    shiftR = Rv - U.r;
    shiftL = Rv + gap + 2 * U.r - (3 * U.r + 0.007 * K);
    const rowPitch = Math.max(U.t, Rv * 0.12);
    // Draw the rows in view: on a tall screen that is more than the framed
    // height.
    const reachY = Math.max(Fs, 2 * Ds * tanV) * 0.8;
    const y0 = Math.max(0, Ty - reachY);
    const y1 = Math.min(Hd, Ty + reachY);
    const pitchDraw = Math.max(rowPitch, (y1 - y0) / 400);
    stack.fill(Hd, Rv, pitchDraw, y0, y1);
    stack.mat.color.copy(gold).lerp(spent, reveal);
    stack.mat.envMapIntensity = 0.68 * (1 - 0.8 * reveal);
    topFace.visible = Hd >= U.t * 0.6 && Hd < Ty + Fs;
    topFace.position.set(0, Hd + Rv * 0.0002, 0);
    topFace.scale.setScalar(Rv);
    shadow.scale.setScalar(Rv * 4.5);
    shadow.position.set(0, Rv * 0.0004, 0);
    glow.visible = true;
    loose.visible = true;
    glow.position.set(0, Hd, 0);
    glow.scale.setScalar(perPx * 120 * (1 + (reduce ? 0 : 0.07 * Math.sin(t * 3.1))));
    glow.material.opacity = (0.32 + 0.12 * Math.cos(t * 2.2)) * (1 - reveal) * sstep(0.2, 0.6, Hd / Fs);

    coinBody.scale.set(U.r, U.t, U.r);
    coinBody.position.y = U.t * 0.5;
    coinFace.scale.setScalar(U.r);
    coinFace.position.y = U.t + U.r * 0.0002;
    hero.rotation.y = reduce ? 0.4 : t * 0.25;
    coinMat.emissiveIntensity = 0.22 + reveal * (0.55 + 0.25 * Math.sin(5.2 * t));
    coinShadow.scale.set(U.r * 3.2, U.r * 2.4 * Math.min(1, U.a * 1.5), 1);
    coinShadow.position.set(coinX, U.r * 0.0005, coinZ);
    const coinMid = U.t * 0.5;

    // Ground and sky follow the scale of the view.
    ground.mesh.position.set(cx, 0, 0);
    ground.mesh.scale.setScalar(Fv * 40);
    ground.uniforms.uUnit.value = Fv;
    ground.uniforms.uEdge.value = mix(3.2, 0.5, lstep(1, 4000, Fv));
    ground.uniforms.uAlpha.value = 1 - 0.55 * lstep(2500, 40000, Fv);
    ground.uniforms.uInk.value = 1 - lstep(800, 6000, Fv) * 0.7;
    const hz = 0.5 + (0.5 * Math.tan(pitch)) / tanV;
    const su = sky.uniforms;
    su.aspect.value = W / H;
    su.time.value = t;
    su.hz.value = hz;
    su.space.value = lstep(1200, 22000, Fv);
    rim.color.copy(rimLow).lerp(rimHigh, lstep(3000, 30000, Fv));

    for (const L of lms) {
      L.outer.visible = L.v > 0.002 && (L.air || L.d.h / perPx > 0.9);
      // Arriving, each model makes its own entrance (life.js); the mountains
      // keep swelling up from the ground, and leaving, everything sinks.
      const arriving = L.to === 1 && !L.mountain;
      L.outer.scale.y = arriving ? 1 : Math.max(L.v, 0.0001);
      // The entrance waits until the model is big enough on screen to see.
      if (L.to !== 1 || L.show !== shows) L.tShow = null;
      L.show = shows;
      if (L.to === 1 && L.tShow == null && (L.air || L.d.h / perPx > 6) && (L.life.ready() || now - L.t0 > 6000)) L.tShow = now;
      const st = L.life.step(t, L.to !== 1 ? -1 : L.tShow == null ? 0 : (now - L.tShow) / 1000);
      L.rise = st.rise;
      L.shown = st.shown;
      // Only objects big enough on screen for a shadow to show cast one.
      if (L.outer.visible) {
        const cast = !L.air && L.d.h / perPx > 40;
        L.outer.traverse((o) => {
          if (o.isMesh && o.name !== 'trail') o.castShadow = cast;
        });
      }
      if (!L.obj || !L.outer.visible) continue;
      if (L.orbit) {
        // A light a few pixels across, or a body at its true size if that
        // is larger, out beside the stack like the planes.
        const s = Math.max(L.d.r || 0, 4 * perPx);
        L.obj.scale.setScalar(s);
        L.sc = s / 15;
        L.lift = s;
        L.xAir = L.side * (L.d.h * 0.22 + 3 * s + 30 * perPx + shiftR);
        continue;
      }
      // Planes keep their true sizes relative to each other, with a 747 at
      // least 120 pixels long, and sit far enough out to clear the stack.
      const sc = Math.max(1, (120 * perPx) / 76.3);
      L.obj.scale.setScalar(sc);
      L.sc = sc;
      L.lift = L.d.top * sc;
      L.xAir = L.side * (L.d.h * 0.22 + 40 * sc + 30 * perPx + shiftR);
      if (L.trail) L.trail.scale.set(Math.max(7000, Fs * 0.3) / (7000 * sc), Math.max(42, perPx * 2.4) / (42 * sc), 1 / sc);
    }
    place(coinX, coinZ);

    const coinPx = (2 * U.r) / perPx;
    coinGlow.position.set(coinX, coinMid, coinZ);
    coinGlow.scale.setScalar(U.r * (5 + 4 * reveal));
    coinGlow.material.opacity = 0.16 + 0.3 * reveal + 0.3 * Math.exp(-(((landed - 0.3) / 0.16) ** 2));

    // Loose coins land on the top while the stack grows.
    if (!reduce && !focus && growing > 0.08 && coinPx > 2.2 && drops.length < MAX_LOOSE && Math.random() < dt * 14) {
      drops.push({ y: Hd + Fs * 0.12, vy: 0, x: (Math.random() - 0.5) * Rv * 0.5, z: (Math.random() - 0.5) * Rv * 0.5, rx: Math.random() * 2, rz: Math.random() * 2, s: (Math.random() - 0.5) * 14 });
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const c = drops[i];
      c.vy -= Fs * 5 * dt;
      c.y += c.vy * dt;
      c.rx += c.s * dt;
      if (c.y <= Hd) drops.splice(i, 1);
    }
    drops.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(c.rx, 0, c.rz * 0.3);
      dummy.scale.set(Rv, rowPitch, Rv);
      dummy.updateMatrix();
      loose.setMatrixAt(i, dummy.matrix);
    });
    loose.count = drops.length;
    loose.instanceMatrix.needsUpdate = true;

    // The key light's shadow covers what is in view, at this scale.
    const viewH = 2 * Ds * tanV;
    const half = 0.62 * Math.max(viewH, (viewH * W) / H);
    const shCam = key.shadow.camera;
    key.target.position.set(cx, Ty * 0.7, 0);
    key.position.copy(key.target.position).addScaledVector(keyDir, half * 4);
    shCam.left = shCam.bottom = -half;
    shCam.right = shCam.top = half;
    shCam.near = half * 0.05;
    shCam.far = half * 9;
    shCam.updateProjectionMatrix();
    key.shadow.normalBias = ((2 * half) / SHADOW_MAP) * 1.2;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);

    // ------------------------------------------------------------ labels
    const w = wal();
    const ap = w.approx ? '~' : '';
    const settled = Math.abs(cam.lH - Math.log(Math.max(targetH, 1e-5))) < 2e-3;
    const shownH = settled ? targetH : Hd;
    const coinsNow = shownH / U.t;
    // While the stack is still growing, the amount line follows the count on
    // screen (rounded as it is shown), not the slider, so the two always agree.
    const nOnScreen = coinsNow < 10 ? Math.round(coinsNow * 10) / 10 : coinsNow < 1e9 ? Math.round(coinsNow) : coinsNow;
    const moving = !settled && landed < 0;
    const nNow = moving ? nOnScreen : coinsNow;
    const xNow = moving ? xFor(w, Math.max(nOnScreen, 1e-9)) : trade;
    const c = ctx(w, Number.isFinite(xNow) ? Math.min(Math.max(xNow, S.input.min), S.input.max) : trade, nNow);
    const aurusOn = landed >= 0 && landed > 0.25;
    // After the fall the figure rolls down from the stack's to a single unit.
    const roll = landed < 0 ? 0 : sstep(0.25, 1.05, landed);
    const nShown = roll > 0 ? Math.exp(mix(Math.log(Math.max(coinsNow, 1e-9)), 0, roll)) : nNow;
    const single = !!S.finale && aurusOn && landed > 0.45;
    hudEl.classList.toggle('one', single);
    hudK.textContent = single ? S.finale.kicker : w.kicker ?? S.text.kicker(c);
    const feeText = (roll > 0 ? '' : ap) + S.text.value(nShown, w);
    if (feeText !== shownFee) {
      hudFee.textContent = feeText;
      shownFee = feeText;
      fitFee();
    }
    hudSwap.textContent = c.line;
    hudX.textContent = single ? S.finale.after(c) : S.text.times(c);
    hudNote.textContent = single ? '' : `${len(shownH)} of ${U.many}, ${near(shownH)}`;
    pinTowerName.textContent = S.text.stack(c);
    pinTowerH.textContent = len(shownH);

    const top = project(0, Hd, 0);
    const base = project(0, 0, 0);
    const show = 1 - hideLabels;

    // The close-up shows once the coin is too small to read in the main view.
    pipOn = !focus && (pipOn ? coinPx < 56 : coinPx < 44);
    for (const e of pipEls) e.classList.toggle('off', !pipOn);
    const pb = pipNow().getBoundingClientRect();
    const showPip = pipOn && pb.width > 20 && pb.bottom > stageR.top && pb.top < stageR.bottom;
    const pipR = showPip ? { x: pb.left - stageR.left, y: pb.top - stageR.top, w: pb.width, h: pb.height } : null;
    if (showPip) {
      // How much larger the close-up draws the coin than the main view does.
      const mag = magFmt(perPx / ((2 * PIP_D * pipTan) / pipR.h));
      if (mag !== shownMag) {
        for (const x of pipX) x.textContent = mag;
        shownMag = mag;
      }
    }

    // Labels go only on the next landmark and the last one passed.
    const blocks = [];
    const shown = [];
    // Labels the stack's tag must not cover: covering one pushes it above
    // the tag, and its leader line then runs through the tag.
    const pinRects = new Set();
    for (const L of lms) {
      const pri = L.i === idx ? 0 : L.i === idx - 1 ? 1 : 1 + idx - L.i;
      if (!show || L.v <= 0.02 || !L.outer.visible || pri > 1) {
        L.pin.style.opacity = 0;
        continue;
      }
      const p = project(L.outer.position.x, (L.d.h + L.lift) * Math.min(L.v, 1) * L.rise, 0);
      if (!L.w) {
        L.w = L.pin.offsetWidth;
        L.h = L.pin.offsetHeight;
      }
      const r = { x: Math.min(Math.max(8, p.x - L.w / 2), W - L.w - 8), y: p.y - L.h - 12, w: L.w, h: L.h };
      const ob = L.air ? null : screenBox(L.obstacle, L.outer.matrixWorld);
      // Seen from above, a model's top face draws higher than the point the
      // leader marks, so keep the label clear of its back edge too.
      if (ob && !L.mountain) r.y = Math.min(r.y, ob.y + ob.h * (1 - Math.min(L.rise, 1)) - L.h - 6);
      shown.push({ L, p, r, pri });
      pinRects.add(r);
      blocks.push(r, { x: p.x - 3, y: r.y + r.h, w: 6, h: Math.max(0, p.y - r.y - r.h) });
      if (ob) blocks.push(ob);
    }
    shown.sort((a, b) => a.pri - b.pri);

    // A dashed line at each plane's height, out to the stack.
    let alt = '';
    for (const L of lms) {
      if (!show || !L.air || !L.outer.visible || L.v < 0.3) continue;
      const y = L.d.h * Math.min(L.v, 1);
      const a = project(0, y, 0);
      const b = project(L.outer.position.x, y, 0);
      if (a.ok && b.ok) alt += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    }
    altEl.setAttribute('d', alt);

    // The gold line that measures the stack against the last landmark it
    // passed, at that landmark's height.
    const M = lms[idx - 1];
    let meas = '';
    let mOn = 0;
    let measRect = null;
    if (show && M && !M.air && M.outer.visible && M.v > 0.5) {
      const y = (M.d.h + M.lift) * M.rise;
      const a = project(M.side * Rv, y, 0);
      const b = project(M.outer.position.x, y, 0);
      if (a.ok && b.ok && Math.abs(a.x - b.x) > 12) {
        meas = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        measRect = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) - 4, w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) + 8 };
        measDot.setAttribute('cx', b.x.toFixed(1));
        measDot.setAttribute('cy', b.y.toFixed(1));
        mOn = Math.min(1, (M.v - 0.5) * 2) * M.shown;
      }
    }
    measEl.setAttribute('d', meas);
    measEl.style.opacity = mOn;
    measDot.style.opacity = mOn;

    // The Aurus coin gets a gold ring while it is small on screen.
    const cp = project(coinX, coinMid, coinZ);
    const rr = Math.max(15, coinPx * 0.58 + 7);
    const ringOn = show && cp.ok && coinPx < 40 ? 1 : 0;
    ringEl.setAttribute('cx', cp.x.toFixed(1));
    ringEl.setAttribute('cy', cp.y.toFixed(1));
    ringEl.setAttribute('r', rr.toFixed(1));
    ringEl.style.opacity = ringOn;
    const ph = reduce ? 0 : (t * 0.7) % 1;
    pulseEl.setAttribute('cx', cp.x.toFixed(1));
    pulseEl.setAttribute('cy', cp.y.toFixed(1));
    pulseEl.setAttribute('r', (rr + ph * 22).toFixed(1));
    pulseEl.style.opacity = reduce ? 0 : ringOn * (1 - ph) * 0.7;

    // Lines from the ring to the near side of the close-up, like a magnifier.
    let mag = '';
    if (ringOn && pipR && pipNow() === pipEls[0]) {
      const { x: bx, y: by, w: bw, h: bh } = pipR;
      const pair =
        cp.y < by ? [[bx, by], [bx + bw, by]]
        : cp.x > bx + bw ? [[bx + bw, by], [bx + bw, by + bh]]
        : cp.x < bx ? [[bx, by], [bx, by + bh]]
        : [[bx, by + bh], [bx + bw, by + bh]];
      for (const [x, y] of pair) {
        const dx = x - cp.x;
        const dy = y - cp.y;
        const l = Math.hypot(dx, dy) || 1;
        mag += `M${(cp.x + (dx / l) * rr).toFixed(1)} ${(cp.y + (dy / l) * rr).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    }
    magEl.setAttribute('d', mag);

    const aw = aurusPin.offsetWidth;
    const ah = aurusPin.offsetHeight;
    const floor = panelR.top - stageR.top - 6;
    const rPx = Rv / perPx;
    // The stack on screen, including the top face seen from above.
    const capPx = rPx * Math.sin(pitch) + 4;
    const stackRect = { x: base.x - rPx - 8, y: top.y - capPx, w: rPx * 2 + 16, h: Math.max(0, base.y - top.y) + capPx * 2 };
    const coinR = Math.max(rr * ringOn, coinPx * 0.55);
    const coinRect = { x: cp.x - coinR, y: cp.y - coinR, w: coinR * 2, h: coinR * 2 };

    // The stack's own tag goes on whichever side of its top is clearest.
    const tw = towerPin.offsetWidth;
    const th = towerPin.offsetHeight;
    const lowSide = idx > 0 ? lms[idx - 1].side : -lms[0].side;
    const ty = Math.min(Math.max(8, top.y - th / 2), H - th - 8);
    const tgap = rPx + 26;
    const sideRect = (sd, dy = 0) => ({ x: Math.min(Math.max(8, sd < 0 ? top.x - tgap - tw : top.x + tgap), W - tw - 8), y: Math.min(Math.max(8, ty + dy), H - th - 8), w: tw, h: th });
    // Level with the top on either side, then above it, then a line higher
    // or lower on either side.
    const cands = [
      { side: lowSide, r: sideRect(lowSide) },
      { side: -lowSide, r: sideRect(-lowSide) },
      { side: 0, r: { x: Math.min(Math.max(8, top.x - tw / 2), W - tw - 8), y: Math.max(8, top.y - capPx - th - 14), w: tw, h: th } },
      { side: lowSide, r: sideRect(lowSide, -(th + 8)) },
      { side: -lowSide, r: sideRect(-lowSide, -(th + 8)) },
      { side: lowSide, r: sideRect(lowSide, th + 8) },
      { side: -lowSide, r: sideRect(-lowSide, th + 8) },
    ];
    const tagBlocks = [...blocks, coinRect, stackRect];
    if (pipR) tagBlocks.push(pipR);
    if (measRect && mOn > 0) tagBlocks.push(measRect);
    // The planes and mountain peaks themselves, so the tag never sits on
    // one.
    const planeRects = new Set();
    for (const L of lms) {
      if (L.mountain && L.outer.visible && L.v > 0.3) {
        // The mountain's outline as a row of columns, each as tall as the
        // highest ground across that slice.
        const mesh = L.model.getObjectByName('model');
        if (!mesh) continue;
        const pf = (L.profile ??= profileOf(mesh.geometry));
        const step = (pf.x1 - pf.x0) / pf.top.length;
        pf.top.forEach((hy, k) => {
          band.min.set(pf.x0 + step * k, pf.y0, 0);
          band.max.set(pf.x0 + step * (k + 1), hy, 0);
          const pr = screenBox(band, mesh.matrixWorld);
          planeRects.add(pr);
          tagBlocks.push(pr);
        });
        continue;
      }
      if (!L.air || !L.outer.visible || L.v < 0.3 || !L.obj) continue;
      const bx = (L.bx ??= L.obj.getObjectByName('bounds'));
      if (!bx) continue;
      if (!bx.geometry.boundingBox) bx.geometry.computeBoundingBox();
      const r = screenBox(bx.geometry.boundingBox, bx.matrixWorld);
      const pr = { x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 };
      planeRects.add(pr);
      tagBlocks.push(pr);
    }
    let best = cands[0];
    let bestScore = Infinity;
    cands.forEach((c, i) => {
      let sc = i * 30;
      // Crossing the stack, the coin, a label or its leader line reads worse
      // than brushing a model.
      for (const o of tagBlocks) {
        // Labels keep 6 px clear of the tag (see below), so count that too.
        const pin = pinRects.has(o);
        sc += overlapArea(c.r, o, pin ? 6 : 0) * (o === stackRect || o === coinRect || planeRects.has(o) ? 4 : o.w <= 6 || pin ? 6 : 1);
      }
      if (sc < bestScore) {
        bestScore = sc;
        best = c;
      }
    });
    // While the labels fade out the tag stays put with them.
    if (show) lastTag = best;
    else if (lastTag) best = lastTag;
    const tRect = best.r;
    towerPin.style.textAlign = best.side < 0 ? 'right' : best.side > 0 ? 'left' : 'center';
    towerPin.style.transform = `translate(${tRect.x}px, ${tRect.y}px)`;
    towerPin.style.opacity = show;
    const dsd = best.side || -1;
    const dx = top.x + dsd * (rPx + 14);
    dim.setAttribute('d', show ? `M${dx - 5} ${base.y}H${dx + 5}M${dx} ${base.y}V${top.y}M${dx - 5} ${top.y}H${dx + 5}` : '');
    const dimRect = { x: dx - 6, y: top.y, w: 12, h: Math.max(0, base.y - top.y) };

    // The coin's label goes under it if there is room, else beside or above
    // it, clear of the stack and its tag.
    const vOff = coinR + 8;
    const hOff = coinR + 10;
    const spots = [
      [cp.x - aw / 2, cp.y + vOff],
      [cp.x - hOff - aw, cp.y - ah / 2],
      [cp.x - aw / 2, cp.y - vOff - ah],
      [cp.x + hOff, cp.y - ah / 2],
    ];
    const avoid = [[stackRect, 20], [tRect, 20], [dimRect, 4], ...blocks.map((o) => [o, 3])];
    if (pipR) avoid.push([pipR, 30]);
    // Small objects beside the coin have no label block of their own yet.
    for (const L of lms) if (!L.air && L.outer.visible && L.v > 0.3 && L.i >= idx - 2) avoid.push([screenBox(L.obstacle, L.outer.matrixWorld), 3]);
    let ax = 0, ay = 0, aBest = Infinity;
    spots.forEach(([x, y], i) => {
      const r = { x: Math.min(Math.max(8, x), W - aw - 8), y: Math.min(y, floor - ah), w: aw, h: ah };
      let sc = i * 40 + Math.abs(r.x - x) * 30 + Math.abs(r.y - y) * 30;
      for (const [o, k] of avoid) sc += overlapArea(r, o) * k;
      sc += overlapArea(r, coinRect) * 20;
      if (r.y < T * 0.6) sc += 1e6;
      if (sc < aBest) {
        aBest = sc;
        ax = r.x;
        ay = r.y;
      }
    });
    aurusPin.style.transform = `translate(${ax}px, ${ay}px)`;
    aurusPin.style.opacity = cp.ok && !focus ? 1 : 0;
    const aRect = { x: ax, y: ay, w: aw, h: ah };

    // After the fall, a gold line runs from the coin to the caption.
    let lead = '';
    if (words > 0 && cp.ok) {
      const edge = cp.x - coinPx * 0.5 - 10;
      const endX = mix(edge, 24, sstep(0.45, 0.75, landed));
      lead = `M${edge.toFixed(1)} ${cp.y.toFixed(1)}L${endX.toFixed(1)} ${cp.y.toFixed(1)}`;
      leadDot.setAttribute('cx', edge.toFixed(1));
      leadDot.setAttribute('cy', cp.y.toFixed(1));
      const fh = finalePin.offsetHeight;
      const fw = finalePin.offsetWidth;
      // Beside the coin when there is room on its left, else above it.
      const beside = edge - 24 > fw + 16;
      const fy = beside ? cp.y - fh - 10 : cp.y - coinPx * 0.6 - fh - 12;
      finalePin.style.transform = `translate(24px, ${Math.max(T * 0.6, fy).toFixed(1)}px)`;
    }
    leadEl.setAttribute('d', lead);
    leadEl.style.opacity = words;
    leadDot.style.opacity = words;
    finalePin.style.opacity = words;

    const placed = pipR ? [tRect, aRect, pipR] : [tRect, aRect];
    for (const { L, p, r, pri } of shown) {
      if (overlapArea(r, tRect, 6) > 0) r.y = tRect.y - r.h - 8;
      r.y = Math.max(8, r.y);
      // Keep labels off the stack itself where it runs behind them: beside
      // it if there is room, else above it.
      if (r.y + r.h > top.y - capPx && r.x < top.x + rPx + 10 && r.x + r.w > top.x - rPx - 10) {
        const nx = L.side > 0 ? top.x + rPx + 10 : top.x - rPx - 10 - r.w;
        if (nx >= 8 && nx + r.w <= W - 8) r.x = nx;
        else {
          r.y = top.y - capPx - r.h - 8;
          if (overlapArea(r, tRect, 6) > 0) r.y = tRect.y - r.h - 8;
        }
      }
      const clash = pri > 1 && placed.some((o) => overlapArea(r, o, 8) > 0);
      if (!clash) placed.push(r);
      L.pin.style.setProperty('--lx', `${Math.min(Math.max(4, p.x - r.x), r.w - 4)}px`);
      L.pin.style.transform = `translate(${r.x}px, ${r.y}px)`;
      L.pin.style.opacity = p.ok && !clash ? Math.min(1, L.v * 1.4) * L.shown : 0;
      L.pin.style.setProperty('--lead', `${Math.max(0, p.y - (r.y + r.h))}px`);
    }

    if (showPip) {
      renderPip(pipR, t, Hd);
      place(coinX, coinZ);
    }
  }

  function renderPip(r, t, Hd) {
    const cx0 = -(2 * U.r + 0.007 * K);
    for (const L of lms) L.outer.position.x = L.air ? L.xAir : L.xc;
    hero.position.set(cx0, 0, U.r * 0.5);
    stack.fill(Hd, U.r, U.t, 0, Math.min(Hd, 0.3 * K));
    topFace.visible = Hd >= U.t * 0.6 && Hd < 0.3 * K;
    topFace.position.set(0, Hd + U.r * 0.0002, 0);
    topFace.scale.setScalar(U.r);
    shadow.scale.setScalar(U.r * 4.5);
    shadow.position.set(0, U.r * 0.0004, 0);
    glow.visible = false;
    loose.visible = false;
    coinShadow.position.set(cx0, U.r * 0.0005, U.r * 0.5);
    coinGlow.position.set(cx0, U.t * 0.5, U.r * 0.5);
    ground.mesh.position.set(cx0 * 0.5, 0, 0);
    ground.mesh.scale.setScalar(5 * K);
    ground.uniforms.uUnit.value = 0.12 * K;
    ground.uniforms.uEdge.value = 3.2;
    ground.uniforms.uAlpha.value = 1;
    ground.uniforms.uInk.value = 1;
    rim.color.copy(rimLow);
    // A little in front and to the left, looking down so the coin's face
    // reads, with both coins above the caption at the bottom.
    const a = -0.28 + (reduce ? 0 : 0.12 * Math.sin(t * 0.35));
    const aimX = cx0 * 0.6;
    pipCam.position.set(aimX + Math.sin(a) * PIP_RUN, PIP_LIFT, 0.004 * K + Math.cos(a) * PIP_RUN);
    pipCam.lookAt(aimX, -0.009 * K, 0.004 * K);
    pipCam.updateProjectionMatrix();
    coinGlow.material.opacity *= 0.35;
    const su = sky.uniforms;
    const pitch = Math.atan2(PIP_LIFT + 0.009 * K, PIP_RUN);
    su.aspect.value = r.w / r.h;
    su.hz.value = 0.5 + (0.5 * Math.tan(pitch)) / pipTan;
    su.space.value = 0;
    const y = H - r.y - r.h;
    renderer.setScissorTest(true);
    renderer.setScissor(r.x, y, r.w, r.h);
    renderer.setViewport(r.x, y, r.w, r.h);
    renderer.autoClear = false;
    renderer.clear(true, true, true);
    renderer.render(scene, pipCam);
    renderer.autoClear = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
  }
  requestAnimationFrame(frame);
  stage.classList.add('ready');
}
