import * as T from 'three';
export function painted(size, paint, height = size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = height;
  paint(canvas.getContext('2d'), size);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// An original struck token. The relief and brushed texture both follow the face.
// spec.ring: up to two words set around the rim (top, then bottom).
// spec.mark: an SVG path struck at the centre, { path, viewBox: [x, y, w, h] }.
export function obverse(spec = {}) {
  const face = painted(1536, (c, n) => {
    c.scale(n / 1024, n / 1024);
    c.translate(512, 512);
    c.fillStyle = '#ffd57f';
    c.fillRect(-512, -512, 1024, 1024);
    function ring(r, w, col) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    const umber = '#713406',
      sun = '#fff9c1';
    for (let i = 0; i < 400; i++) ring(i + 0.33, 0.5, i % 2 ? '#ffe89e' : '#edaf5d');
    for (const r of [354, 366, 465, 487]) {
      ring(r, 6, umber);
      ring(r - 4, 4, sun);
    }
    for (let i = 0; i < 132; i++) {
      c.rotate(Math.PI / 66);
      c.fillStyle = umber;
      c.fillRect(-3, 472, 6, 12);
      c.fillStyle = sun;
      c.fillRect(-3, 471, 2, 11);
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 66px Geist,Arial';
    c.letterSpacing = '6px';
    for (const [label, dir] of (spec.ring ?? []).slice(0, 2).map((w, i) => [String(w).toUpperCase(), i ? -1 : 1])) {
      const widths = [...label].map((ch) => c.measureText(ch).width + 6);
      const total = widths.reduce((a, b) => a + b, 0);
      let run = 0;
      [...label].forEach((ch, i) => {
        const at = (run + widths[i] / 2 - total / 2) / 410;
        run += widths[i];
        c.save();
        c.rotate(at * dir);
        c.fillStyle = sun;
        c.fillText(ch, 1, -414 * dir + 3);
        c.fillStyle = umber;
        c.fillText(ch, 0, -414 * dir);
        c.restore();
      });
    }
    c.letterSpacing = '0px';
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.rotate(Math.PI / 2 + i * 0.12);
        c.translate(0, 414 * side);
        c.beginPath();
        const r = i === 0 ? 22 : 7;
        c.moveTo(-r, 0);
        c.lineTo(0, -r * 1.25);
        c.lineTo(r, 0);
        c.lineTo(0, r * 1.25);
        c.closePath();
        c.fillStyle = umber;
        c.fill();
        c.restore();
      }
    }
    for (let i = 0; i < 120; i++) {
      c.save();
      c.rotate((Math.PI * i) / 60);
      c.fillStyle = '#a95e1655';
      c.fillRect(-1.6, 250, 3, i % 5 === 0 ? 92 : 80);
      c.restore();
    }
    // The mark, struck in relief at the centre of the face. Its longer side
    // spans 329 px of the 1024 px face.
    if (spec.mark) {
      const [vx, vy, vw, vh] = spec.mark.viewBox;
      const k = 329.16 / Math.max(vw, vh);
      const mark = new Path2D(spec.mark.path);
      c.save();
      c.scale(k, k);
      c.translate(-(vx + vw / 2), -(vy + vh / 2));
      c.lineJoin = 'round';
      c.translate(5, 7);
      c.fillStyle = '#fff6c4';
      c.fill(mark);
      c.translate(-5, -7);
      c.strokeStyle = '#5a2a08';
      c.lineWidth = 10;
      c.stroke(mark);
      c.fillStyle = umber;
      c.fill(mark);
      c.restore();
    }
    let seed = 17;
    const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    c.fillStyle = '#52231226';
    for (let i = 0; i < 65000; i++) c.fillRect(rng() * 1024 - 512, rng() * 1024 - 512, 1, 1);
  });
  const g = new T.Group();
  const mat = new T.MeshStandardMaterial({
    map: face,
    bumpMap: face,
    bumpScale: 0.003,
    metalness: 0.54,
    roughness: 0.36,
  });
  const disk = new T.Mesh(new T.CircleGeometry(0.981, 180), mat);
  disk.rotation.x = -Math.PI * 0.5;
  g.add(disk);
  const rim = new T.Mesh(
    new T.TorusGeometry(0.98, 0.016, 12, 180),
    new T.MeshStandardMaterial({ color: '#ffbc37', metalness: 0.8, roughness: 0.24 }),
  );
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  return g;
}

// A plain banknote-like face for paper units: a border, a central oval and the
// face's text in two corners. It is generic on purpose: no portrait or
// seal, so it never reads as a copy of a real note.
export function note(face = {}, a = 0.425, paper = '#c9d3bd') {
  const W = 1024, H = Math.round(1024 * a);
  const tex = painted(
    W,
    (c) => {
      c.fillStyle = paper;
      c.fillRect(0, 0, W, H);
      const ink = face.ink ?? '#33473a';
      c.strokeStyle = ink;
      c.globalAlpha = 0.55;
      c.lineWidth = 10;
      c.strokeRect(26, 26, W - 52, H - 52);
      c.lineWidth = 3;
      c.strokeRect(46, 46, W - 92, H - 92);
      c.globalAlpha = 0.16;
      for (let i = 0; i < 60; i++) {
        c.beginPath();
        c.ellipse(W / 2, H / 2, 70 + i * 2.2, (H / 2 - 70) * (0.4 + i * 0.01), 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.globalAlpha = 0.5;
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(W / 2, H / 2, 150, H / 2 - 80, 0, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 0.85;
      c.fillStyle = ink;
      c.textBaseline = 'middle';
      c.font = `700 ${Math.round(H * 0.2)}px Geist,Arial`;
      if (face.text) {
        c.textAlign = 'left';
        c.fillText(face.text, 78, 70 + H * 0.1);
        c.textAlign = 'right';
        c.fillText(face.text, W - 78, H - 70 - H * 0.1);
      }
      c.globalAlpha = 1;
    },
    H,
  );
  const g = new T.Group();
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0, envMapIntensity: 0.5 });
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2 * a), mat);
  sheet.rotation.x = -Math.PI * 0.5;
  g.add(sheet);
  return g;
}

// What lies on top of a unit: the struck face of a coin, the printed face of
// a note, or nothing for plain shapes.
export function topOf(unit) {
  if (unit.shape === 'coin') return obverse(unit.face);
  if (unit.shape === 'bill') return note(unit.face, unit.a, unit.color);
  return new T.Group();
}
