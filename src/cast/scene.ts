import { castLayout } from "./cast";
import type { Grid } from "./engine";

export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

export const hash = (a: number, b: number, c = 0) => {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export type Glyph = {
  // Bounds in CSS pixels relative to the region.
  x: number;
  y: number;
  w: number;
  h: number;
  draw: (ctx: CanvasRenderingContext2D, outline?: number) => void;
};

// The geometry of the Cast wordmark, cropped to the area around it.
export class Scene {
  // Region origin in page CSS pixels, and size.
  ox: number;
  oy: number;
  w: number;
  h: number;
  glyphs: Glyph[];
  H: number;
  reach: number;
  cell: number;
  cols: number;
  rows: number;
  // The letter covering each dither cell, or -1.
  inside: Int8Array;

  constructor(
    public g: Grid,
    public dpr: number,
  ) {
    const { glyphs, box, len } = castLayout(g);
    const cell = (this.cell = g.cell);
    this.reach = len * cell;
    const reach = this.reach + 24;
    const c0 = Math.max(0, Math.floor((box.x - 200) / cell));
    const r0 = Math.max(0, Math.floor((box.y - 140) / cell));
    const c1 = Math.min(g.cols, Math.ceil((box.x + box.w + Math.max(reach, 200)) / cell));
    const r1 = Math.min(g.rows, Math.ceil((box.y + box.h + Math.max(reach, 220)) / cell));
    this.ox = c0 * cell;
    this.oy = r0 * cell;
    this.cols = c1 - c0;
    this.rows = r1 - r0;
    this.w = this.cols * cell;
    this.h = this.rows * cell;

    const probe = canvas(this.cols, this.rows).getContext("2d", { willReadFrequently: true })!;
    const n = this.cols * this.rows;
    this.inside = new Int8Array(n).fill(-1);
    this.glyphs = glyphs.map((gl, i) => {
      probe.setTransform(1, 0, 0, 1, 0, 0);
      probe.clearRect(0, 0, this.cols, this.rows);
      probe.setTransform(1 / cell, 0, 0, 1 / cell, -this.ox / cell, -this.oy / cell);
      gl.font(probe);
      probe.fillText(gl.ch, gl.x, gl.y);
      const d = probe.getImageData(0, 0, this.cols, this.rows).data;
      // Bounds come from the rendered glyph.
      let [x0, y0, x1, y1] = [this.cols, this.rows, 0, 0];
      for (let k = 0; k < n; k++) {
        const v = d[k * 4 + 3];
        if (!v) continue;
        if (v > 127) this.inside[k] = i;
        const c = k % this.cols;
        const r = (k / this.cols) | 0;
        x0 = Math.min(x0, c);
        x1 = Math.max(x1, c + 1);
        y0 = Math.min(y0, r);
        y1 = Math.max(y1, r + 1);
      }
      return {
        x: x0 * cell,
        y: y0 * cell,
        w: (x1 - x0) * cell,
        h: (y1 - y0) * cell,
        draw: (ctx, outline = 0) => {
          gl.font(ctx);
          ctx.textAlign = "left";
          if (outline) {
            ctx.lineJoin = "round";
            ctx.lineWidth = outline * 2;
            ctx.strokeText(gl.ch, gl.x - this.ox, gl.y - this.oy);
          } else ctx.fillText(gl.ch, gl.x - this.ox, gl.y - this.oy);
        },
      };
    });
    this.H = this.glyphs[0].h;
  }

  // A transparent layer covering the region, drawn in CSS pixels.
  layer(fn?: (ctx: CanvasRenderingContext2D) => void) {
    const c = canvas(Math.round(this.w * this.dpr), Math.round(this.h * this.dpr));
    if (fn) fn(this.ctx(c));
    return c;
  }

  ctx(c: HTMLCanvasElement) {
    const ctx = c.getContext("2d")!;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return ctx;
  }

  at(x: number, y: number) {
    const c = Math.floor(x / this.cell);
    const r = Math.floor(y / this.cell);
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c;
  }
}
