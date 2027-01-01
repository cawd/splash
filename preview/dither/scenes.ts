import { clamp, diffuse, drawMark, smooth, type Box, type Glyph, type Grid, type Mark, type Scene } from "./engine";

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
function faces(place: (g: Grid) => { box?: Box; align?: Align; m?: Mark }, scale = 1): Pick<Scene, "solid" | "clear"> {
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

// Solid letters throwing a long dithered shadow that ends on the margin.
const castMark = (g: Grid): Mark => (g.narrow ? { ...stack, lead: 0.2 } : wide);
const castLen = (g: Grid) => (g.narrow ? g.boxes.mark.w * 0.1 : Math.min(g.boxes.mark.h * 0.36, g.boxes.mark.w * 0.1));
const castBox = (g: Grid): Box => {
  const b = g.boxes.mark;
  const d = castLen(g) * 0.85;
  return { x: b.x, y: b.y, w: b.w - d, h: b.h - d };
};
const castAlign = (g: Grid) => ({ y: g.narrow ? 0.6 : 0 });
const cast: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { mask, box } = measure(g, castBox(g), castAlign(g), castMark(g));
    const len = castLen(g) / g.cell;
    const split = Math.round((box.y + box.h / 2) / g.cell);
    const dist = new Float32Array(mask.length).fill(1e9);
    const upper = new Uint8Array(mask.length);
    for (let cy = 0; cy < g.rows; cy++)
      for (let cx = 0; cx < g.cols; cx++) {
        const i = cy * g.cols + cx;
        if (mask[i] > 0.5) {
          dist[i] = 0;
          upper[i] = g.narrow && cy < split ? 1 : 0;
        } else if (cx > 0 && cy > 0) {
          dist[i] = dist[i - g.cols - 1] + 1;
          upper[i] = dist[i - g.cols - 1] < 1e9 ? upper[i - g.cols - 1] : 0;
        }
      }
    g.each((x, y, i, t) => {
      // The upper row on mobile casts a shorter shadow so the rows stay apart.
      const d = dist[i] / (upper[i] ? len * 0.55 : len);
      return d < 1 && t < 1 - d ? 1 : 0;
    });
  },
  ...faces((g) => ({ box: castBox(g), align: castAlign(g), m: castMark(g) }), 0.6),
};

// The same geometry, exposed for the interactive versions of Cast.
export function castLayout(g: Grid) {
  const glyphs: Glyph[] = [];
  const ctx = document.createElement("canvas").getContext("2d")!;
  const box = drawMark(ctx, g.family, castBox(g), castMark(g), castAlign(g), 0, glyphs);
  return { glyphs, box, len: castLen(g) / g.cell, gap: (g.narrow ? 4 : Math.max(5, g.w / 220)) * 0.6 };
}

// A lit sphere rendered in diffused dots, behind solid letters.
function orbPlace(g: Grid) {
  const b = g.boxes.mark;
  const m: Mark = g.narrow ? { lines: ["CAWD"], stretch: "condensed", weight: 900, track: 0 } : wide;
  if (!g.narrow) return { box: b, align: { x: 0, y: 1 }, m };
  const ink = measure(g, b, undefined, m).box;
  const group = ink.h + Math.min(ink.w * 0.68, b.h) - ink.h * 0.3;
  const box = { ...b, h: b.h - Math.max(0, b.h - group) * 0.4 };
  return { box, align: { x: 0.5, y: 1 }, m };
}
const orb: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { box, align, m } = orbPlace(g);
    const { mask, box: ink } = measure(g, box, align, m);
    const b = g.boxes.orb;
    // Find the W from the ink runs just below the cap line: C, A, three for W, D.
    const row = Math.round((ink.y + ink.h * 0.12) / g.cell);
    const runs: number[][] = [];
    for (let col = 0; col < g.cols; col++) {
      if (g.at(mask, col, row) <= 0.5) continue;
      if (g.at(mask, col - 1, row) > 0.5) runs[runs.length - 1][1] = (col + 1) * g.cell;
      else runs.push([col * g.cell, (col + 1) * g.cell]);
    }
    const wMid = runs.length === 6 ? (runs[2][0] + runs[4][1]) / 2 : ink.x + ink.w * 0.6;
    const bottom = ink.y + ink.h * (g.narrow ? 0.3 : 0.4);
    const r = Math.min(g.narrow ? ink.w * 0.34 : Math.min(b.w / 2, ink.w * 0.21), (bottom - b.y) / 2);
    // Sit squarely behind the W on desktop, and behind the W and D on mobile.
    const ox = g.narrow ? ink.x + ink.w * 0.97 - r : wMid;
    const oy = bottom - r;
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
  ...faces(orbPlace),
};

// Letters cross a diagonal seam and reverse on the solid side.
// The seam is crisp through the letters and opens into dots beyond them.
const cutMark: Mark = { ...stack, lead: 0.16 };
function cut(g: Grid) {
  const p = g.boxes.panel;
  const align = g.narrow ? { x: 0.5, y: 1 } : { x: 1, y: 0.75 };
  const { mask, box } = measure(g, p, align, cutMark);
  // (nx, ny) points across the seam into the solid side. This route crosses
  // the C and D and passes between the A and W.
  const [nx, ny] = g.narrow ? [0.6, -0.8] : [0.65, -0.76];
  const cx = box.x + box.w * 0.5;
  const cy = box.y + box.h * 0.5;
  // The seam stays crisp only as far as it touches lettering in each direction.
  const reach = [box.h * 0.3, box.h * 0.3];
  for (let row = 0; row < g.rows; row++)
    for (let col = 0; col < g.cols; col++) {
      if (mask[row * g.cols + col] < 0.3) continue;
      const x = (col + 0.5) * g.cell - cx;
      const y = (row + 0.5) * g.cell - cy;
      if (Math.abs(x * nx + y * ny) > g.cell * 5) continue;
      const s = -x * ny + y * nx;
      const k = s < 0 ? 0 : 1;
      reach[k] = Math.max(reach[k], Math.abs(s) + g.cell * 3);
    }
  // On squarer screens the seam bends upward past the C to keep the headline clear.
  let bend = 0;
  if (!g.narrow) {
    const h = g.boxes.title;
    const kx = h.x + h.w - cx;
    const ky = h.y + h.h * 0.5 - cy;
    const beyond = -(-kx * ny + ky * nx) - reach[0];
    if (beyond > 40) bend = Math.max(0, (kx * nx + ky * ny + 70) / beyond);
  }
  return { p, align, box, cx, cy, nx, ny, reach, bend };
}
const cutout: Scene = {
  cell: 4,
  narrowCell: 3,
  colors: ["ink"],
  paint(g) {
    const { p, box, cx, cy, nx, ny, reach, bend } = cut(g);
    const spread = g.narrow ? 90 : Math.min(200, g.w * 0.13);
    const depth = (Math.abs(nx) * box.w + Math.abs(ny) * box.h) * (g.narrow ? 0.42 : 0.4);
    g.each((x, y, i, t) => {
      const s = (x - cx) * -ny + (y - cy) * nx;
      const along = Math.abs(s) - reach[s < 0 ? 0 : 1];
      const d = (x - cx) * nx + (y - cy) * ny - (s < 0 && along > 0 ? bend * along : 0);
      const w = along > 0 ? spread * (0.3 + 0.7 * smooth(0, spread * 1.2, along)) : 0;
      if (g.narrow && y > p.y + p.h + 16) return 0;
      const edge = g.narrow ? smooth(p.y + p.h + 16, p.y + p.h, y) : 1;
      const v = w < 1 ? (d > -g.cell * 2 ? 1 : 0) : clamp((g.narrow ? 0.5 : 0.4) + d / w);
      // Deep inside, the solid side thins out parallel to the seam.
      const out = Math.hypot(Math.max(box.x - x, x - box.x - box.w, 0), Math.max(box.y - y, y - box.y - box.h, 0));
      const deep = 1 - smooth(depth, depth * 2.2, d) * (g.narrow ? 0.7 : 0.8) * smooth(0, depth * 0.6, out);
      return t < v * edge * deep ? 1 : 0;
    });
  },
  solid(ctx, g) {
    const { p, align, cx, cy, nx, ny, reach } = cut(g);
    const L = 6000;
    const side = (s: number, [back, ahead]: number[] = [L, L]) => {
      const [x0, y0] = [cx + ny * back, cy - nx * back];
      const [x1, y1] = [cx - ny * ahead, cy + nx * ahead];
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1 + nx * L * s, y1 + ny * L * s);
      ctx.lineTo(x0 + nx * L * s, y0 + ny * L * s);
      ctx.closePath();
    };
    ctx.globalCompositeOperation = "destination-out";
    side(-1, reach);
    ctx.fill();
    ctx.save();
    side(1);
    ctx.clip();
    mark(g, ctx, p, align, cutMark);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
    side(-1);
    ctx.clip();
    ctx.fillStyle = g.pal.ink;
    mark(g, ctx, p, align, cutMark);
  },
};

// Solid letters standing on a waterline, with a reflection that breaks into dots.
const rMark = (g: Grid): Mark => (g.narrow ? { lines: ["CAWD"], stretch: "condensed", weight: 900, track: 0 } : wide);
const rDepth = (g: Grid) => (g.narrow ? 1.1 : 0.75);
function water(g: Grid) {
  const b = g.boxes.mark;
  const box = { ...b, h: b.h / (1.08 + rDepth(g)) };
  return { box, align: { x: 0.5, y: 1 }, m: rMark(g) };
}
const mirror: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    const { box, align, m } = water(g);
    const ink = measure(g, box, align, m).box;
    const top = Math.round((ink.y + ink.h + (g.narrow ? 6 : 10)) / g.cell);
    const line = top * g.cell;
    const depth = Math.min(ink.h * rDepth(g), g.boxes.mark.y + g.boxes.mark.h - line);
    const refl = g.mask((ctx) => {
      ctx.translate(0, line);
      ctx.scale(1, g.narrow ? -1.2 : -1);
      ctx.translate(0, -(ink.y + ink.h));
      mark(g, ctx, box, align, m);
    });
    const band = 4;
    g.each((x, y, i, t, cx, cy) => {
      const f = (y - line) / depth;
      if (f < 0 || f > 1) return 0;
      const row = Math.floor((cy - top) / band);
      const k = (row * band * g.cell) / depth;
      // Gaps between bands open gradually with depth.
      const open = k < 0.2 ? 0 : k < 0.55 ? 1 : 2;
      if ((cy - top) % band >= band - open) return 0;
      const shift = Math.round(Math.sin(row * 1.3) * k * k * (g.narrow ? 3 : 6));
      return g.at(refl, cx + shift, cy) > 0.5 && t < 1 - k * 0.78 ? 1 : 0;
    });
  },
  ...faces(water),
};

// Two copies of the wordmark recede upward, each in a lighter screen of dots.
const eMark = (g: Grid): Mark =>
  g.narrow ? { lines: ["CAWD"], stretch: "semi-condensed", weight: 800, track: 0.02 } : { ...wide, track: 0.01 };
const eStep = (g: Grid) => (g.narrow ? 0.32 : 0.3);
function echoPlace(g: Grid) {
  const b = g.boxes.mark;
  const total = 1 + 2 * eStep(g);
  const h = b.h / total;
  if (!g.narrow) return { box: { ...b, y: b.y + b.h - h, h }, align: { x: 0.5, y: 1 }, m: eMark(g) };
  const ink = measure(g, { ...b, h }, undefined, eMark(g)).box;
  const y = b.y + (b.h - ink.h * total) * 0.4 + ink.h * (total - 1);
  return { box: { ...b, y, h: ink.h }, align: { x: 0.5, y: 1 }, m: eMark(g) };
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
    const levels = [0.75, 0.375];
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
      for (let k = 0; k < levels.length; k++) {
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

export const scenes = { cutout, orb, mirror, cast, echo };
export type SceneName = keyof typeof scenes;
