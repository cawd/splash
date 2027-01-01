import { drawMark, type Box, type Glyph, type Grid, type Mark, type Scene } from "./engine";

export const NARROW = "(max-width: 760px), (max-aspect-ratio: 1/1)";

const wide: Mark = { lines: ["CAWD"], stretch: "expanded", track: -0.015 };
const stack: Mark = { lines: ["CA", "WD"], stretch: "expanded", track: -0.01, lead: 0.1 };

// Solid letters throwing a long dithered shadow that ends on the margin.
const castMark = (g: Grid): Mark => (g.narrow ? { ...stack, lead: 0.2 } : wide);
const castLen = (g: Grid) => (g.narrow ? g.boxes.mark.w * 0.1 : Math.min(g.boxes.mark.h * 0.36, g.boxes.mark.w * 0.1));
const castBox = (g: Grid): Box => {
  const b = g.boxes.mark;
  const d = castLen(g) * 0.85;
  return { x: b.x, y: b.y, w: b.w - d, h: b.h - d };
};
const castAlign = (g: Grid) => ({ y: g.narrow ? 0.6 : 0 });
export const cast: Scene = {
  cell: 3,
  narrowCell: 2,
  colors: ["accent"],
  paint(g) {
    let box!: ReturnType<typeof drawMark>;
    const mask = g.mask((ctx) => (box = drawMark(ctx, g.family, castBox(g), castMark(g), castAlign(g))));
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
  clear(ctx, g, gap) {
    drawMark(ctx, g.family, castBox(g), castMark(g), castAlign(g), gap * 0.6);
  },
  solid(ctx, g) {
    ctx.fillStyle = g.pal.ink;
    drawMark(ctx, g.family, castBox(g), castMark(g), castAlign(g));
  },
};

// The same geometry, exposed for the hover effect.
export function castLayout(g: Grid) {
  const glyphs: Glyph[] = [];
  const ctx = document.createElement("canvas").getContext("2d")!;
  const box = drawMark(ctx, g.family, castBox(g), castMark(g), castAlign(g), 0, glyphs);
  return { glyphs, box, len: castLen(g) / g.cell };
}
