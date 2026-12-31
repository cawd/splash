import { bayer, clamp, diffuse, drawMark, smooth, type Box, type Grid, type Mark, type Scene } from "./engine";

export const NARROW = "(max-width: 760px), (max-aspect-ratio: 1/1)";

const wide: Mark = { lines: ["CAWD"], stretch: "expanded", track: -0.015 };
const stack: Mark = { lines: ["CA", "WD"], stretch: "expanded", track: -0.01, lead: 0.1 };
const markFor = (g: Grid) => (g.narrow ? stack : wide);

function mark(g: Grid, ctx: CanvasRenderingContext2D, box: Box = g.boxes.mark, align?: { x?: number; y?: number }, m = markFor(g)) {
  return drawMark(ctx, g.family, box, m, align);
}

function measure(g: Grid, box: Box = g.boxes.mark, align?: { x?: number; y?: number }, m = markFor(g)) {
  let out!: ReturnType<typeof mark>;
  const mask = g.mask((ctx) => (out = mark(g, ctx, box, align, m)));
  return { mask, box: out };
}

// Letters that start solid and break into dots along a diagonal.
const tall: Mark = { lines: ["CAWD"], stretch: "semi-expanded", weight: 900, track: -0.02 };
const dStack: Mark = { lines: ["CA", "WD"], stretch: "normal", weight: 900, track: -0.02, lead: 0.08 };
const dMark = (g: Grid) => (g.narrow ? dStack : tall);
// k = base + wu * u + wv * v across the wordmark's box.
const dAxis = (g: Grid) => (g.narrow ? [0.45, 0.65, 0] : [0.85, -0.3, 0.3]);
const dStart = 0.36;
const dissolve: Scene = {
  cell: 4,
  narrowCell: 3,
  colors: ["ink", "accent"],
  paint(g) {
    const { mask, box } = measure(g, g.boxes.mark, undefined, dMark(g));
    const [wu, wv, base] = dAxis(g);
    const off = Math.max(2, Math.round((box.h * (g.narrow ? 0.035 : 0.07)) / g.cell));
    g.each((x, y, i, t, cx, cy) => {
      const k = base + (wu * (x - box.x)) / box.w + (wv * (y - box.y)) / box.h;
      if (mask[i] > 0.5) return k > dStart - 0.04 && t < 1 - smooth(dStart, 1.1, k) * 0.7 ? 1 : 0;
      if (g.at(mask, cx - off, cy - off) > 0.5) return t < 0.75 * (1 - smooth(dStart, dStart + 0.4, k)) ? 2 : 0;
      return 0;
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

// Solid letters throwing a long dithered shadow.
const castLen = (g: Grid) => (g.narrow ? g.boxes.mark.w * 0.13 : Math.min(g.boxes.mark.h * 0.36, g.boxes.mark.w * 0.1));
const castBox = (g: Grid): Box => {
  const b = g.boxes.mark;
  const d = castLen(g);
  return { x: b.x, y: b.y, w: b.w - d * 0.8, h: b.h - d * 0.8 };
};
const cast: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { mask } = measure(g, castBox(g), { y: 0 });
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
      return d < 1 && t < 1.05 - d * 1.05 ? 1 : 0;
    });
  },
  solid(ctx, g) {
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx, castBox(g), { y: 0 });
  },
};

// A lit sphere rendered in diffused dots, behind solid letters.
const orb: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const b = g.boxes.orb;
    const r = Math.min(b.w, b.h) / 2;
    const ox = b.x + b.w / 2;
    const oy = b.y + b.h / 2;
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
  solid(ctx, g) {
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx);
  },
};

// Letters cross a hard diagonal edge and reverse where they meet the solid side.
function cut(g: Grid) {
  const p = g.boxes.panel;
  const inset = g.narrow ? 24 : Math.max(48, p.w * 0.1);
  const inner = { x: p.x + inset, y: p.y + inset, w: p.w - inset * 2, h: p.h - inset * 2 };
  // (nx, ny) points across the edge into the solid side.
  let [nx, ny] = g.narrow ? [0.6, -0.8] : [0.75, 0.66];
  const cx = p.x + p.w * 0.5;
  const cy = p.y + p.h * 0.5;
  // Keep the solid side clear of the text beside or below the panel.
  const nav = g.boxes.nav;
  const keep = g.narrow ? { x: g.w, y: p.y + p.h } : { x: nav.x + nav.w + 48, y: g.h };
  const dx = keep.x - cx;
  const dy = keep.y - cy;
  if (dx * nx + dy * ny > 0) {
    const len = Math.hypot(dx, dy);
    [nx, ny] = [dy / len, -dx / len];
  }
  const far = (g.w - cx) * nx + (ny > 0 ? g.h - cy : -cy) * ny;
  return { inner, cx, cy, nx, ny, far };
}
const cutout: Scene = {
  cell: 4,
  narrowCell: 3,
  colors: ["ink", "accent"],
  paint(g) {
    const { inner, cx, cy, nx, ny, far } = cut(g);
    const halo = g.mask((ctx) => mark(g, ctx, inner, { x: 0.5, y: 0.5 }, stack), g.narrow ? 14 : 30);
    g.each((x, y, i, t, gx, gy) => {
      const d = ((x - cx) * nx + (y - cy) * ny) / far;
      if (d < -0.05) return 0;
      const f = smooth(0.42, 1, d) * (1 - smooth(0.02, 0.3, halo[i]));
      if (t < 1 - f * 1.3) return 1;
      return bayer(gx, gy + 4) < 1.5 - f * 1.3 ? 2 : 0;
    });
  },
  solid(ctx, g) {
    const { inner, cx, cy, nx, ny } = cut(g);
    const L = 6000;
    const side = (s: number) => {
      ctx.beginPath();
      ctx.moveTo(cx - ny * L, cy + nx * L);
      ctx.lineTo(cx + ny * L, cy - nx * L);
      ctx.lineTo(cx + ny * L + nx * L * s, cy - nx * L + ny * L * s);
      ctx.lineTo(cx - ny * L + nx * L * s, cy + nx * L + ny * L * s);
      ctx.closePath();
    };
    ctx.globalCompositeOperation = "destination-out";
    side(-1);
    ctx.fill();
    ctx.save();
    side(1);
    ctx.clip();
    mark(g, ctx, inner, { x: 0.5, y: 0.5 }, stack);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
    side(-1);
    ctx.clip();
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx, inner, { x: 0.5, y: 0.5 }, stack);
  },
};

// Rings of dithered light radiating from one corner, like a broadcast.
const rAlign = (g: Grid) => ({ x: 0, y: g.narrow ? 1 : 0.5 });
const ripple: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const b = g.boxes.mark;
    const halo = g.mask((ctx) => mark(g, ctx, b, rAlign(g)), g.narrow ? 5 : 8);
    const ox = g.w;
    const oy = 0;
    const reach = g.narrow ? (b.y + b.h) * 1.25 : Math.hypot(g.w, g.h) * 0.62;
    const wave = g.narrow ? 50 : Math.max(76, g.w / 14);
    g.each((x, y, i, t) => {
      const d = Math.hypot(x - ox, y - oy);
      if (d > reach || halo[i] > 0.12) return 0;
      const edge = g.narrow ? smooth(b.y + b.h + 16, b.y + b.h - 70, y) : 1;
      const fall = (1 - smooth(reach * 0.3, reach, d)) * edge;
      const ring = (d / wave) % 1;
      const v = d < wave * 1.4 ? edge : (1 - ring) ** 1.5 * fall * 1.2;
      return t < v ? 1 : 0;
    });
  },
  solid(ctx, g) {
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx, g.boxes.mark, rAlign(g));
  },
};

export const scenes = { dissolve, cast, orb, cutout, ripple };
export type SceneName = keyof typeof scenes;
