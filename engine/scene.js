// Loads the scene a page shows (scenes/<name>.js), fills in every default
// and checks it, so app.js only ever sees a complete scene. Mistakes are
// reported in plain words, on the page and in the console.
import { LANDMARKS, orbit } from './models.js';
import { loadCustom } from './custom.js';

const SHAPES = {
  coin: (u) => ({ r: u.d / 2, a: 1, t: u.t }),
  disc: (u) => ({ r: u.d / 2, a: 1, t: u.t }),
  bill: (u) => ({ r: u.w / 2, a: u.l / u.w, t: u.t }),
  box: (u) => ({ r: u.w / 2, a: u.l / u.w, t: u.t }),
};
const ARRIVALS = ['build', 'drop', 'pop', 'tumble', 'drive'];

export const fmt = {
  // 12,345, or 1.5 under ten.
  num: (n) => (n < 10 && !Number.isInteger(n) ? n.toFixed(1) : Math.round(n).toLocaleString('en-US')),
  // 408.6 billion, 2.5 trillion; plain numbers below a billion.
  words(n) {
    for (const [k, s] of [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion']]) if (n >= k) return `${+(n / k).toPrecision(4)} ${s}`;
    return fmt.num(n);
  },
  // 2.51 m, 14.7 cm, 1.20 km.
  len(m) {
    if (m < 0.01) return (m * 1000).toFixed(m < 0.001 ? 2 : 1) + ' mm';
    if (m < 1) return (m * 100).toFixed(1) + ' cm';
    if (m < 1000) return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : Math.round(m).toLocaleString('en-US')) + ' m';
    const km = m / 1000;
    return (km < 10 ? km.toFixed(2) : km < 100 ? km.toFixed(1) : Math.round(km).toLocaleString('en-US')) + ' km';
  },
  // $85.00 under a thousand, $1,234 above.
  usd: (v) =>
    v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US') : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  // 100, 1K, 10K, 1M, 1B, 1T.
  short(v) {
    for (const [k, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (v >= k) return +(v / k).toPrecision(3) + s;
    return String(+v.toPrecision(3));
  },
};

class SceneError extends Error {}
const fail = (msg) => {
  throw new SceneError(msg);
};

function showError(msg) {
  console.error('true-scale scene: ' + msg);
  const el = document.createElement('div');
  el.setAttribute('role', 'alert');
  el.style.cssText = 'position:fixed;left:16px;right:16px;top:16px;z-index:99;padding:14px 18px;border-radius:12px;background:#3b0d0d;color:#ffd9d9;font:500 15px/1.45 Geist,system-ui,sans-serif;white-space:pre-wrap';
  el.textContent = 'Scene error: ' + msg;
  document.body.append(el);
}

export async function loadScene() {
  const q = new URLSearchParams(location.search);
  const name = q.get('scene') || document.documentElement.dataset.scene || 'aurus-fees';
  try {
    if (!/^[\w-]+$/.test(name)) fail(`"${name}" is not a scene name: use letters, numbers, - and _.`);
    let mod;
    try {
      mod = await import(`./scenes/${name}.js`);
    } catch (e) {
      fail(`could not load scenes/${name}.js: ${e.message}`);
    }
    const S = await resolve(mod.default, q.has('film'));
    S.name = name;
    return S;
  } catch (e) {
    showError(e instanceof SceneError ? e.message : String(e?.stack || e));
    throw e;
  }
}

async function resolve(raw, film) {
  if (!raw || typeof raw !== 'object') fail('the scene file must `export default { ... }`.');
  const S = { ...raw };
  for (const k of ['title', 'intro']) if (typeof S[k] !== 'string' || !S[k]) fail(`"${k}" must be a sentence of text.`);
  S.heading ??= S.title;
  S.fine ??= [];
  if (!Array.isArray(S.fine)) fail('"fine" must be a list of paragraphs.');

  // ---------------------------------------------------------------- unit
  const u = { ...(S.unit ?? fail('"unit" is missing: what is stacked, and its true size.')) };
  if (!SHAPES[u.shape]) fail(`unit.shape must be one of ${Object.keys(SHAPES).join(', ')}.`);
  const need = u.shape === 'coin' || u.shape === 'disc' ? ['d', 't'] : ['w', 'l', 't'];
  for (const k of need) if (!(u[k] > 0)) fail(`unit.${k} must be a size in metres above zero (a ${u.shape} needs ${need.join(', ')}).`);
  if (u.t > 0.5) fail(`unit.t is ${u.t} m; sizes are in metres, so 1.75 mm is 0.00175.`);
  Object.assign(u, SHAPES[u.shape](u));
  u.one ??= u.shape;
  u.many ??= u.one + 's';
  u.color ??= { coin: '#ffb937', disc: '#d9d4c8', bill: '#c9d3bd', box: '#d9d4c8' }[u.shape];
  u.metal ??= u.shape === 'coin' ? 0.67 : 0.02;
  u.rough ??= u.shape === 'coin' ? 0.275 : 0.7;
  u.drawn ??= `at true size, ${sizeWords(u)}`;
  S.unit = u;

  // ---------------------------------------------------------------- input
  const inp = { ...(S.input ?? fail('"input" is missing: the slider, from min to max.')) };
  if (!(inp.min > 0 && inp.max > inp.min)) fail('input.min and input.max must be numbers above zero, with max above min.');
  if (inp.max / inp.min < 10) fail('the slider should span at least ten times from input.min to input.max; it moves in steps of size, not of amount.');
  inp.start ??= Math.sqrt(inp.min * inp.max);
  inp.start = Math.min(inp.max, Math.max(inp.min, inp.start));
  inp.prefix ??= '';
  inp.suffix ??= '';
  inp.format ??= (x) => inp.prefix + Math.round(x).toLocaleString('en-US') + inp.suffix;
  inp.short ??= (x) => inp.prefix + fmt.short(x) + inp.suffix;
  inp.tick ??= (x) => inp.prefix + fmt.short(x);
  inp.label ??= 'Amount';
  S.input = inp;

  // ---------------------------------------------------------------- series
  if (!Array.isArray(S.series) || !S.series.length) fail('"series" must list at least one thing to stack, each with a count(x) function.');
  if (S.series.length > 8) fail('keep "series" to 8 or fewer: each one is a button.');
  S.series = S.series.map((s, i) => checkSeries(s, i, S));
  const t = S.text ?? {};
  S.text = {
    value: t.value ?? ((n) => `${fmt.words(n)} ${n === 1 ? u.one : u.many}`),
    kicker: t.kicker ?? ((c) => c.name + (c.note ? ` \u00b7 ${c.note.replace('~', '')}` : '')),
    line: t.line ?? ((c) => `${inp.label}: ${c.input}`),
    times: t.times ?? ((c) => c.near[0].toUpperCase() + c.near.slice(1)),
    stack: t.stack ?? ((c) => c.name),
    say: t.say ?? ((c) => `${c.name}: ${c.value} ${c.line}, ${c.count} ${u.many}. As a stack that is ${c.height} tall, ${c.near}.`),
  };
  S.single = { label: `One ${u.one}`, color: u.shape === 'coin' ? '#ffc44a' : u.color, ...(S.single ?? {}) };
  if (S.finale) S.finale = { title: `One ${u.one}`, sub: '', kicker: S.single.label, after: (c) => `${c.name}: ${c.value}`, ...S.finale };
  // The table's third column is the value, when the scene says what n units
  // are worth; otherwise the count alone.
  const many = u.many[0].toUpperCase() + u.many.slice(1);
  S.table = {
    title: (c) => `Every option ${c.line}`,
    head: t.value ? ['', 'Note', 'Amount', many] : ['', 'Note', many],
    compare: (c) => c.near,
    ...(S.table ?? {}),
  };
  S.table.value = !!t.value;

  // ---------------------------------------------------------------- landmarks
  S.landmarks = await landmarks(S.landmarks ?? 'all');

  // ---------------------------------------------------------------- film
  if (film) {
    const f = { move: 0.8, hold: 0.45, lead: 900, camera: 1.8, ...(S.film ?? {}) };
    f.card = { after: 2.7, hold: 2.5, ...(f.card ?? {}) };
    if (typeof f.series === 'string') {
      f.series = S.series.find((s) => s.id === f.series) ?? fail(`film.series "${f.series}" is not one of the series ids.`);
    } else if (f.series) f.series = checkSeries(f.series, 'film', S);
    else f.series = S.series[0];
    S.film = f;
  } else S.film = null;

  // The stack must grow as the slider moves up.
  for (const s of S.series) {
    let prev = -1;
    for (let k = 0; k <= 40; k++) {
      const x = inp.min * (inp.max / inp.min) ** (k / 40);
      const n = s.count(x);
      if (!Number.isFinite(n) || n < 0) fail(`series "${s.id}": count(${x}) gave ${n}; it must be a number of units, 0 or more.`);
      if (n < prev * 0.999) fail(`series "${s.id}": count(x) must not shrink as x grows (it does near x = ${Math.round(x)}).`);
      prev = n;
    }
  }
  return S;
}

function checkSeries(s, i, S) {
  if (!s || typeof s !== 'object') fail(`series ${i} must be an object.`);
  if (typeof s.count !== 'function') fail(`series ${s.id ?? i} needs count(x): how many units it is when the slider reads x.`);
  return { id: String(s.id ?? `s${i}`), name: s.name ?? String(s.id ?? `Series ${i + 1}`), note: s.note ?? '', ...s, approx: !!s.approx };
}

function sizeWords(u) {
  const mm = (m) => `${+(m * 1000).toPrecision(3)} mm`;
  if (u.shape === 'coin' || u.shape === 'disc') return `${mm(u.d)} across and ${mm(u.t)} thick`;
  return `${mm(u.w)} by ${mm(u.l)} and ${mm(u.t)} thick`;
}

async function landmarks(spec) {
  const lib = new Map(LANDMARKS.map((d) => [d.id, d]));
  let items;
  if (spec === 'all') items = LANDMARKS.map((d) => d.id);
  else if (Array.isArray(spec)) items = spec;
  else if (spec && typeof spec === 'object') {
    // { except: [...], add: [...] }
    const out = new Set(spec.except ?? []);
    for (const id of out) if (!lib.has(id)) fail(`landmarks.except: "${id}" is not in the library (${[...lib.keys()].join(', ')}).`);
    items = [...LANDMARKS.map((d) => d.id).filter((id) => !out.has(id)), ...(spec.add ?? [])];
  } else fail('"landmarks" must be "all", a list, or { except: [...], add: [...] }.');
  const out = [];
  const seen = new Set();
  for (const it of items) {
    if (typeof it === 'string') {
      if (!lib.has(it)) fail(`landmark "${it}" is not in the library. Library ids: ${[...lib.keys()].join(', ')}. To add your own, give an object with id, name, h and a model or shape.`);
      out.push(lib.get(it));
      seen.add(it);
      continue;
    }
    const d = { ...it };
    if (!d.id || !/^[\w-]+$/.test(d.id)) fail('each landmark you add needs an id of letters, numbers, - or _.');
    if (lib.has(d.id) || seen.has(d.id)) fail(`landmark id "${d.id}" is already taken.`);
    seen.add(d.id);
    if (!(d.h > 0)) fail(`landmark "${d.id}" needs h: its true height in metres.`);
    if (!d.name) fail(`landmark "${d.id}" needs a name.`);
    if (!d.model && !['box', 'cylinder', 'orbit'].includes(d.shape)) fail(`landmark "${d.id}" needs a model file (model: 'models/custom/x.glb') or a shape ('box', 'cylinder', or 'orbit' for a height in the sky).`);
    if (d.arrive && !ARRIVALS.includes(d.arrive)) fail(`landmark "${d.id}": arrive must be one of ${ARRIVALS.join(', ')}.`);
    // "A shipping container" reads "about a shipping container" in sentences.
    d.ref ??= /^(A|An|The) /.test(d.name) ? d.name[0].toLowerCase() + d.name.slice(1) : d.name;
    d.label ??= `${+d.h.toPrecision(3)} m`;
    d.custom = true;
    d.baked = true;
    if (d.shape === 'orbit') {
      // A height in the sky, like the space station's orbit: a light (or a
      // body of radius r) at that height, out beside the stack.
      d.kind = 'orbit';
      d.build = () => orbit(d.h, d.r || 0);
      out.push(d);
      continue;
    }
    try {
      d.build = await loadCustom(d);
    } catch (e) {
      fail(`could not load landmark "${d.id}" (${d.model ?? d.shape}): ${e.message}`);
    }
    out.push(d);
  }
  out.sort((a, b) => a.h - b.h);
  if (!out.length) fail('"landmarks" is empty: the stack needs something to be measured against.');
  return out;
}
