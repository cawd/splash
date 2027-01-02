// A light canvas version of the particle wave in Phone/SignalSwarm.swift
// and Mac/PillSwarmRenderer.swift. One shared motion drives every view.

(function () {
  const { sin, cos, exp, sqrt, abs, min, max, floor, round } = Math;
  const bell = (x) => exp(-x * x);
  const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (a, b) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.545; return s - floor(s); };
  const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

  // Precomputed colors: 6 hues x 2 warmth x 4 focus levels.
  const COLORS = [];
  for (let h = 0; h < 6; h++) for (let w = 0; w < 2; w++) for (let f = 0; f < 4; f++) {
    const c = mix(mix(mix([148, 110, 255], [46, 176, 255], h / 5), [255, 97, 79], w), [227, 251, 255], (f / 3) * 0.9);
    COLORS.push(`rgb(${c.map(round)})`);
  }
  const buckets = COLORS.map(() => []);

  const REST = { a: 0.22, open: 0.12 };
  const motion = { t: 3.2, ...REST, live: 0, clock: 0 };
  const views = [];
  let raf = 0, last = 0, speaking = false, still = false;

  function wave(g, w, h, o) {
    const { t, a, open, live } = o.m || motion;
    const phase = 1.68 * t + 0.3 * sin(0.9 * t);
    const sx = w / 2 / o.ex, sy = h / 2 / o.ey;
    for (const b of buckets) b.length = 0;
    for (let r = -o.rows; r <= o.rows; r++) {
      const v = r / o.rows;
      const drift = 0.19 * t * cos(2.45 * v) + 0.074 * sin(1.16 * t + 3.3 * v) + 0.16 * v;
      const sp = o.sp + 0.004 * sin(v * 3.1);
      const wv = 1 - 0.94 * smooth(0.56, 1.11, abs(v));
      const lift = open * (0.49 - 0.18 * a) * sin(1.57 * v);
      const i1 = floor((1.5 - drift) / sp);
      for (let i = Math.ceil((-1.5 - drift) / sp); i <= i1; i++) {
        const x = (i + (r & 1) * 0.5) * sp + drift;
        const weight = (1 - smooth(0.68, 1.53, abs(x))) * wv;
        if (weight < 0.03) continue;
        const env = bell(0.91 * x) * (1 - 0.71 * smooth(1.04, 1.66, abs(x)));
        const crest = 4.1 * x - phase + 2.7 * v + 0.32 * sin(2.1 * x + 4 * v - 0.57 * phase);
        const curl = 6.6 * x + 0.79 * phase - 3.8 * v;
        const n1 = hash(i, r), n2 = hash(r + 7, i);
        let y = env * ((0.185 + 0.18 * a + 0.025 * live) * v + (0.068 + 0.345 * a) * sin(crest) + (0.026 + 0.087 * a) * cos(curl));
        y += bell(1.25 * x) * lift + 0.034 * sin(5.4 * x - 0.73 * phase) * bell(0.74 * x) + (0.005 + 0.04 * v * v) * sin(t + 6.28 * n1) * env;
        if (o.pill) y *= 1.95 / (1 + 0.93 * abs(y));
        const focus = (0.52 + 0.48 * cos(3.2 * x - 1.87 * v - 0.95 * phase)) * 0.51 + (0.5 + 0.5 * cos(crest + 0.36 * sin(curl))) * 0.49;
        const hue = round((0.5 + 0.5 * sin(1.7 * x - 2.7 * v - 0.83 * phase)) * 5);
        const warm = sin(2.5 * x + 2.8 * v + 0.52 * phase) > 0.8 ? 1 : 0;
        const f = round(smooth(0.5, 1, focus) * 3);
        buckets[(hue * 2 + warm) * 4 + f].push(w / 2 + x * sx, h / 2 - y * sy, o.dot * (0.5 + 0.8 * focus) * sqrt(weight) * (0.85 + 0.3 * n2));
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (const [k, alpha] of [[3.2, 0.07], [1, o.alpha]]) {
      g.globalAlpha = alpha;
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        if (!b.length) continue;
        g.fillStyle = COLORS[i];
        g.beginPath();
        for (let j = 0; j < b.length; j += k > 1 ? 9 : 3) {
          const s = b[j + 2] * k;
          if (k > 1) { g.moveTo(b[j] + s / 2, b[j + 1]); g.arc(b[j], b[j + 1], s / 2, 0, 6.283); }
          else g.rect(b[j] - s * 0.7, b[j + 1] - s / 2, s * 1.4, s);
        }
        g.fill();
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // Pass a fixed motion `m` for a still picture.
  function add(canvas, kind, m) {
    const pill = kind === 'pill', w = pill ? 94 : 240, h = pill ? 28 : 110;
    canvas.width = w * 2; canvas.height = h * 2;
    const g = canvas.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    const o = pill ? { ex: 1.6, ey: 1.45, rows: 7, sp: 0.045, dot: 1, alpha: 0.7, pill, m } : { ex: 1.6, ey: 1.1, rows: 15, sp: 0.036, dot: 1.25, alpha: 0.8, m };
    const view = { on: true, draw() { g.clearRect(0, 0, w, h); wave(g, w, h, o); } };
    if (!m) views.push(view);
    view.draw();
    return view;
  }

  function frame(now) {
    raf = 0;
    const dt = min(0.05, max(0, (now - last) / 1000));
    if (dt < 0.03) { raf = requestAnimationFrame(frame); return; }
    last = now;
    const c = (motion.clock += dt);
    // Gentle, syllable-like movement.
    const syl = 0.5 + 0.5 * sin(c * 7.1) * sin(c * 2.3 + 1), k = 1 - exp(-dt * 6);
    motion.a += ((speaking ? 0.34 + 0.14 * syl : REST.a) - motion.a) * k;
    motion.open += ((speaking ? 0.14 + 0.14 * syl : REST.open) - motion.open) * k;
    motion.live += ((speaking ? 1 : 0) - motion.live) * k;
    motion.t += dt * (0.25 + 0.9 * motion.a) * min(1, 0.15 + motion.live * 2);
    for (const v of views) if (v.on) v.draw();
    // Come to rest shortly after a reading ends.
    if (speaking || motion.live > 0.01) raf = requestAnimationFrame(frame);
  }

  window.Swarm = {
    add,
    still(v) { still = v; },
    speak(on) {
      speaking = on;
      if (!still && !raf && (on || motion.live > 0.01)) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
  };
})();
