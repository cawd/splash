import { clamp, diffuse, drawMark, smooth, type Box, type Grid, type Mark, type Scene } from "./engine";

export const NARROW = "(max-width: 760px), (max-aspect-ratio: 1/1)";

type Align = { x?: number; y?: number };
const wide: Mark = { lines: ["CAWD"], stretch: "expanded", track: -0.015 };
const stack: Mark = { lines: ["CA", "WD"], stretch: "expanded", track: -0.01, lead: 0.1 };
const markFor = (g: Grid) => (g.narrow ? stack : wide);

function mark(g: Grid, ctx: CanvasRenderingContext2D, box: Box = g.boxes.mark, align?: Align, m = markFor(g), outline = 0) {
  return drawMark(ctx, g.family, box, m, align, outline);
}

function measure(g: Grid, box: Box = g.boxes.mark, align?: Align, m = markFor(g)) {
  let out!: ReturnType<typeof mark>;
  const mask = g.mask((ctx) => (out = mark(g, ctx, box, align, m)));
  return { mask, box: out };
}

// Solid letter faces with a clear margin cut out of the dots behind them.
function faces(place: (g: Grid) => { box?: Box; align?: Align; m?: Mark } = () => ({}), scale = 1): Pick<Scene, "solid" | "clear"> {
  return {
    clear(ctx, g, gap) {
      const { box, align, m } = place(g);
      mark(g, ctx, box, align, m, gap * scale);
    },
    solid(ctx, g) {
      const { box, align, m } = place(g);
      ctx.fillStyle = g.pal.ink;
      mark(g, ctx, box, align, m);
    },
  };
}

// Letters that start solid and open into dots along a diagonal, keeping a firm edge.
const tall: Mark = { lines: ["CAWD"], stretch: "semi-expanded", weight: 900, track: -0.02 };
const dStack: Mark = { lines: ["CA", "WD"], stretch: "semi-expanded", weight: 900, track: -0.02, lead: 0.1 };
const dMark = (g: Grid) => (g.narrow ? dStack : tall);
// k = base + wu * u + wv * v across the wordmark's box.
const dAxis = (g: Grid) => (g.narrow ? [0.45, 0.65, 0] : [0.85, -0.3, 0.3]);
const dStart = 0.28;
const dissolve: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["ink", "accent"],
  paint(g) {
    const draw = (ctx: CanvasRenderingContext2D) => mark(g, ctx, g.boxes.mark, undefined, dMark(g));
    const { mask, box } = measure(g, g.boxes.mark, undefined, dMark(g));
    const core = g.mask(draw, g.narrow ? 3.5 : 6);
    const [wu, wv, base] = dAxis(g);
    g.each((x, y, i, t) => {
      if (mask[i] <= 0.5) return 0;
      const k = base + (wu * (x - box.x)) / box.w + (wv * (y - box.y)) / box.h;
      if (k < dStart - 0.04) return 0;
      const s = smooth(dStart, 1.0, k);
      const rim = 1 - smooth(0.5, 0.8, core[i]);
      const v = 1 - s * 0.62 * (1 - rim * 0.75);
      return t < v ? 1 : 2;
    });
  },
  solid(ctx, g) {
    // Redraw the fully solid region with smooth edges.
    const { box } = measure(g, g.boxes.mark, undefined, dMark(g));
    const [wu, wv, base] = dAxis(g);
    const at = (v: number) => box.x + ((dStart - base - wv * v) / wu) * box.w;
    ctx.beginPath();
    ctx.moveTo(-g.w * 4, box.y - box.h);
    ctx.lineTo(at(-1), box.y - box.h);
    ctx.lineTo(at(2), box.y + 2 * box.h);
    ctx.lineTo(-g.w * 4, box.y + 2 * box.h);
    ctx.clip();
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx, g.boxes.mark, undefined, dMark(g));
  },
};

// Solid letters throwing a long dithered shadow that ends on the margin.
const castMark = (g: Grid): Mark => (g.narrow ? { ...stack, lead: 0.16 } : wide);
const castLen = (g: Grid) => (g.narrow ? g.boxes.mark.w * 0.1 : Math.min(g.boxes.mark.h * 0.36, g.boxes.mark.w * 0.1));
const castBox = (g: Grid): Box => {
  const b = g.boxes.mark;
  const d = castLen(g) * 0.85;
  return { x: b.x, y: b.y, w: b.w - d, h: b.h - d };
};
const castAlign = (g: Grid) => ({ y: g.narrow ? 1 : 0 });
const cast: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { mask } = measure(g, castBox(g), castAlign(g), castMark(g));
    const len = castLen(g) / g.cell;
    const dist = new Float32Array(mask.length).fill(1e9);
    for (let cy = 0; cy < g.rows; cy++)
      for (let cx = 0; cx < g.cols; cx++) {
        const i = cy * g.cols + cx;
        if (mask[i] > 0.5) dist[i] = 0;
        else if (cx > 0 && cy > 0) dist[i] = dist[i - g.cols - 1] + 1;
      }
    g.each((x, y, i, t) => {
      const d = dist[i] / len;
      return d < 1 && t < 1 - d ? 1 : 0;
    });
  },
  ...faces((g) => ({ box: castBox(g), align: castAlign(g), m: castMark(g) }), 0.6),
};

// A lit sphere rendered in diffused dots, behind solid letters.
const orb: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const b = g.boxes.orb;
    const r = Math.min(b.w, b.h) / 2;
    const ox = b.x + b.w - r;
    const oy = b.y + r;
    const f = new Float32Array(g.cols * g.rows);
    g.each((x, y, i) => {
      const nx = (x - ox) / r;
      const ny = (y - oy) / r;
      const q = nx * nx + ny * ny;
      if (q < 1) {
        const l = clamp(-0.55 * nx - 0.6 * ny + 0.58 * Math.sqrt(1 - q));
        f[i] = clamp(1.1 - l * 1.12);
      }
      return 0;
    });
    const d = diffuse(f, g.cols, g.rows);
    g.each((x, y, i) => (Math.hypot(x - ox, y - oy) < r ? d[i] : 0));
  },
  ...faces((g) => ({ align: { x: g.narrow ? 0.5 : 0 } })),
};

// Letters cross a diagonal seam and reverse on the solid side.
// The seam is crisp through the letters and opens into dots beyond them.
function cut(g: Grid) {
  const p = g.boxes.panel;
  const align = g.narrow ? { x: 0.5, y: 1 } : { x: 1, y: 1 };
  const box = measure(g, p, align, stack).box;
  // (nx, ny) points across the seam into the solid side.
  let [nx, ny] = g.narrow ? [0.6, -0.8] : [0.62, 0.785];
  const cx = box.x + box.w * (g.narrow ? 0.5 : 0.5);
  const cy = box.y + box.h * 0.5;
  // Keep the solid side clear of the text beside or below the panel.
  const nav = g.boxes.nav;
  const keep = g.narrow ? { x: g.w + 60, y: p.y + p.h } : { x: nav.x + nav.w + 60, y: g.h };
  const dx = keep.x - cx;
  const dy = keep.y - cy;
  if (dx * nx + dy * ny > 0) {
    const len = Math.hypot(dx, dy);
    [nx, ny] = [dy / len, -dx / len];
  }
  return { p, align, box, cx, cy, nx, ny };
}
const cutout: Scene = {
  cell: 4,
  narrowCell: 3,
  colors: ["ink"],
  paint(g) {
    const { p, box, cx, cy, nx, ny } = cut(g);
    const reach = (Math.abs(nx) * box.h + Math.abs(ny) * box.w) * (g.narrow ? 0.45 : 0.3);
    const spread = g.narrow ? 90 : Math.min(260, g.w * 0.17);
    const depth = (Math.abs(nx) * box.w + Math.abs(ny) * box.h) * (g.narrow ? 0.4 : 0.3);
    g.each((x, y, i, t) => {
      const d = (x - cx) * nx + (y - cy) * ny;
      const along = Math.abs((x - cx) * -ny + (y - cy) * nx);
      const w = spread * smooth(reach, reach + spread * 1.4, along);
      if (g.narrow && y > p.y + p.h + 8) return 0;
      const edge = g.narrow ? smooth(p.y + p.h + 8, p.y + p.h - 60, y) : 1;
      const v = w < 1 ? (d > -g.cell * 2 ? 1 : 0) : clamp(0.5 + d / w);
      // Deep inside, the solid side thins out in bands parallel to the seam.
      const out = Math.hypot(Math.max(box.x - x, x - box.x - box.w, 0), Math.max(box.y - y, y - box.y - box.h, 0));
      const deep = 1 - smooth(depth, depth * 2.1, d) * 0.8 * smooth(0, depth * 0.6, out);
      return t < v * edge * deep ? 1 : 0;
    });
  },
  solid(ctx, g) {
    const { p, align, box, cx, cy, nx, ny } = cut(g);
    const reach = (Math.abs(nx) * box.h + Math.abs(ny) * box.w) * (g.narrow ? 0.45 : 0.3);
    const L = 6000;
    const side = (s: number, half = L) => {
      const tx = -ny * half;
      const ty = nx * half;
      ctx.beginPath();
      ctx.moveTo(cx - tx, cy - ty);
      ctx.lineTo(cx + tx, cy + ty);
      ctx.lineTo(cx + tx + nx * L * s, cy + ty + ny * L * s);
      ctx.lineTo(cx - tx + nx * L * s, cy - ty + ny * L * s);
      ctx.closePath();
    };
    ctx.globalCompositeOperation = "destination-out";
    side(-1, reach);
    ctx.fill();
    ctx.save();
    side(1);
    ctx.clip();
    mark(g, ctx, p, align, stack);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
    side(-1);
    ctx.clip();
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx, p, align, stack);
  },
};

// A few rings of dithered light radiating from one corner, like a broadcast.
const ripple: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const b = g.boxes.mark;
    const near = g.mask((ctx) => mark(g, ctx), g.narrow ? 30 : 60);
    const ox = g.w;
    const reach = g.narrow ? Math.min(g.w * 0.95, b.y + b.h) : Math.hypot(g.w, g.h) * 0.46;
    const wave = reach / 4.2;
    g.each((x, y, i, t) => {
      const d = Math.hypot(x - ox, y);
      if (d > reach) return 0;
      const fall = (1 - smooth(reach * 0.35, reach, d)) * (1 - smooth(0.02, 0.3, near[i]) * 0.85);
      const ring = (d / wave) % 1;
      const v = d < wave * 1.2 ? 1 : clamp(1 - ring * 1.25) ** 1.4 * fall * 1.15;
      return t < v ? 1 : 0;
    });
  },
  ...faces(),
};

// Solid letters standing on a waterline, with a reflection that breaks into dots.
const rMark = (g: Grid): Mark => (g.narrow ? { lines: ["CAWD"], stretch: "condensed", weight: 900, track: 0 } : wide);
const rAlign = { x: 0.5, y: 1 };
function water(g: Grid) {
  const b = g.boxes.mark;
  const box = { ...b, h: b.h * (g.narrow ? 0.52 : 0.58) };
  return { box, align: rAlign, m: rMark(g) };
}
const mirror: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { box, align, m } = water(g);
    const ink = measure(g, box, align, m).box;
    const line = ink.y + ink.h + (g.narrow ? 6 : 10);
    const depth = Math.min(ink.h * (g.narrow ? 1.5 : 0.8), g.boxes.mark.y + g.boxes.mark.h - line);
    const refl = g.mask((ctx) => {
      ctx.translate(0, line);
      ctx.scale(1, g.narrow ? -1.5 : -1);
      ctx.translate(0, -(ink.y + ink.h));
      mark(g, ctx, box, align, m);
    });
    const band = g.narrow ? 2 : 3;
    g.each((x, y, i, t, cx, cy) => {
      const f = (y - line) / depth;
      if (f < 0 || f > 1) return 0;
      const row = Math.floor(cy / band);
      const shift = Math.round(Math.sin(row * 1.7) * f * f * (g.narrow ? 6 : 10));
      if (row % 3 === 2 && f > 0.25) return 0;
      return g.at(refl, cx + shift, cy) > 0.5 && t < 1 - f * 0.95 ? 1 : 0;
    });
  },
  ...faces(water),
};

// Three copies of the wordmark recede upward, each in a lighter screen of dots.
const eMark = (g: Grid): Mark => (g.narrow ? { lines: ["CAWD"], stretch: "condensed", weight: 900, track: 0.01 } : wide);
const eStep = (g: Grid) => (g.narrow ? 0.36 : 0.26);
function echoPlace(g: Grid) {
  const b = g.boxes.mark;
  const h = b.h / (1 + 3 * eStep(g));
  return { box: { ...b, y: b.y + b.h - h, h }, align: { x: 0.5, y: 1 }, m: eMark(g) };
}
const echo: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { box, align, m } = echoPlace(g);
    const { mask, box: ink } = measure(g, box, align, m);
    const step = Math.round((ink.h * eStep(g)) / g.cell);
    const gap = 2;
    const levels = [0.8, 0.5, 0.25];
    // Only the upper silhouette echoes, which keeps the counters clean.
    const topRow = new Int32Array(g.cols).fill(g.rows);
    for (let cx = 0; cx < g.cols; cx++)
      for (let cy = 0; cy < g.rows; cy++)
        if (mask[cy * g.cols + cx] > 0.5) {
          topRow[cx] = cy;
          break;
        }
    g.each((x, y, i, t, cx, cy) => {
      if (cy >= topRow[cx]) return 0;
      for (let k = 0; k < 3; k++) {
        const o = step * (k + 1);
        if (g.at(mask, cx, cy + o) > 0.5) {
          // Leave a hairline between neighbouring copies.
          if (k > 0 && g.at(mask, cx, cy + o - step + gap) > 0.5) return 0;
          return t < levels[k] ? 1 : 0;
        }
      }
      return 0;
    });
  },
  ...faces(echoPlace, 0.6),
};

export const scenes = { dissolve, cast, orb, cutout, ripple, mirror, echo };
export type SceneName = keyof typeof scenes;
