// Recording mode (?film). It runs before app.js: the page's clock and
// animation frames follow the recorder, one frame at a time, instead of the
// screen, and CSS transitions are held to the same clock. After the tour
// ends it shows the scene's end card.
(() => {
  let vt = 0;
  const queue = [];
  performance.now = () => vt;
  window.requestAnimationFrame = (cb) => queue.push(cb);
  window.cancelAnimationFrame = () => {};

  // Each CSS transition starts at the recorder's time when it first appears.
  const born = new WeakMap();
  function holdCss() {
    for (const a of document.getAnimations()) {
      if (!born.has(a)) {
        born.set(a, vt);
        a.pause();
      }
      a.currentTime = vt - born.get(a);
    }
  }

  const sstep = (a, b, x) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  let t0 = null;
  let landAt = null;
  let wasOn = false;

  function endCard() {
    const on = document.getElementById('play').getAttribute('aria-pressed') === 'true';
    if (t0 !== null && wasOn && !on && landAt === null) landAt = vt;
    wasOn = on;
    const card = document.getElementById('card');
    if (!card) return;
    const at = landAt === null ? Infinity : landAt + window.FILM.card.after * 1000;
    card.style.opacity = sstep(at, at + 450, vt);
    for (const el of card.querySelectorAll('[data-at]')) {
      const d = at + Number(el.dataset.at) * 1000;
      const u = sstep(d, d + 350, vt);
      el.style.opacity = u * Number(el.dataset.o || 1);
      el.style.transform = `translateY(${(7 * (1 - u)).toFixed(2)}px)`;
    }
  }

  window.FILMCTL = {
    step(ms) {
      vt += ms;
      for (const cb of queue.splice(0)) cb(vt);
      holdCss();
      endCard();
    },
    start() {
      t0 = vt;
      document.getElementById('play').click();
    },
    // Seconds since start, and when the coin landed and the film ends.
    get time() {
      return t0 === null ? 0 : (vt - t0) / 1000;
    },
    get landed() {
      return landAt === null ? null : (landAt - t0) / 1000;
    },
    get end() {
      return landAt === null ? null : (landAt - t0) / 1000 + window.FILM.card.after + window.FILM.card.hold;
    },
  };
})();
