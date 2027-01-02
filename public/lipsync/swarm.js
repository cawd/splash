// A light canvas version of the particle wave in Mac/PillSwarmRenderer.swift,
// in its colors for a light or dark background.

(function () {
  const { sin, cos, exp, sqrt, abs, min, max, floor, round } = Math;
  const bell = (x) => exp(-x * x);
  const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (a, b) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.545; return s - floor(s); };
  const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

  // Precomputed colors: 6 hues x 2 warmth x 4 focus levels.
  const palette = (core, depth) => {
    const list = [];
    for (let h = 0; h < 6; h++) for (let w = 0; w < 2; w++) for (let f = 0; f < 4; f++) {
      const c = mix(mix(mix([148, 110, 255], [46, 176, 255], h / 5), [255, 97, 79], w), core, (f / 3) * depth);
      list.push(`rgb(${c.map(round)})`);
    }
    return list;
  };
  const COLORS = palette([92, 84, 230], 0.8), NIGHT = palette([227, 251, 255], 0.75);
  const buckets = COLORS.map(() => []);

  const REST = { a: 0.22, open: 0.12 };

  function wave(g, w, h, o, dark) {
    const { t, a, open, live } = o.m;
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
        const focus = (0.52 + 0.48 * cos(3.2 * x - 1.87 * v - 0.95 * phase)) * 0.51 + (0.5 + 0.5 * cos(crest + 0.36 * sin(curl))) * 0.49;
        const hue = round((0.5 + 0.5 * sin(1.7 * x - 2.7 * v - 0.83 * phase)) * 5);
        const warm = sin(2.5 * x + 2.8 * v + 0.52 * phase) > 0.8 ? 1 : 0;
        const f = round(smooth(0.5, 1, focus) * 3);
        buckets[(hue * 2 + warm) * 4 + f].push(w / 2 + x * sx, h / 2 - y * sy, o.dot * (0.5 + 0.8 * focus) * sqrt(weight) * (0.85 + 0.3 * n2));
      }
    }
    g.globalCompositeOperation = 'source-over';
    const colors = dark ? NIGHT : COLORS;
    for (const [k, alpha] of [[3.2, dark ? 0.1 : 0.07], [1, dark ? 0.95 : o.alpha]]) {
      g.globalAlpha = alpha;
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        if (!b.length) continue;
        g.fillStyle = colors[i];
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

  // The caller drives the motion, so any moment can be drawn on its own.
  // The wider, flatter wave on the iPhone's reading screen.
  function screen(canvas, w, h, k) {
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    const g = canvas.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    const o = { ex: 1.6, ey: 1.9, rows: 13, sp: 0.022, dot: 1.7, alpha: 0.9, m: { t: 3.2, ...REST, live: 0 } };
    return {
      draw(t, live, dark) {
        const syl = 0.5 + 0.5 * sin(t * 7.1) * sin(t * 2.3 + 1);
        Object.assign(o.m, { t: 3.2 + t * 0.8, live, a: REST.a + (0.14 + 0.16 * syl) * live, open: REST.open + (0.02 + 0.12 * syl) * live });
        g.clearRect(0, 0, w, h); wave(g, w, h, o, dark);
      },
    };
  }

  window.Swarm = { screen };
})();
