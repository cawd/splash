import { render, type Grid } from "@/dither/engine";
import { castLayout, scenes } from "@/dither/scenes";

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
  i: number;
  // Bounds in CSS pixels relative to the region.
  x: number;
  y: number;
  w: number;
  h: number;
  draw: (ctx: CanvasRenderingContext2D, outline?: number) => void;
};

// The Cast wordmark split into layers, cropped to the area around it.
export class Scene {
  // Region origin in page CSS pixels, and size.
  ox: number;
  oy: number;
  w: number;
  h: number;
  glyphs: Glyph[];
  H: number;
  gap: number;
  reach: number;
  cell: number;
  cols: number;
  rows: number;
  // Shadow density (1 at the letters) and owning letter, per dither cell.
  shade: Float32Array;
  owner: Int8Array;
  inside: Int8Array;
  // Resting shadow with the gap around letters removed, and the faces alone.
  shadow: HTMLCanvasElement;
  faces: HTMLCanvasElement;

  constructor(
    public g: Grid,
    public dpr: number,
    dev: number,
  ) {
    const { glyphs, box, len, gap } = castLayout(g);
    const cell = (this.cell = g.cell);
    this.gap = gap;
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
    this.owner = new Int8Array(n).fill(-1);
    this.shade = new Float32Array(n);
    const lines: number[] = [];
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
      lines.push(gl.line);
      return {
        i,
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

    const dist = new Float32Array(n);
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++) {
        const k = r * this.cols + c;
        if (this.inside[k] >= 0) {
          this.owner[k] = this.inside[k];
          continue;
        }
        const p = k - this.cols - 1;
        if (r > 0 && c > 0 && this.owner[p] >= 0) {
          const o = this.owner[p];
          const L = len * (g.narrow && lines[o] === 0 ? 0.55 : 1);
          dist[k] = dist[p] + 1;
          if (dist[k] < L) {
            this.owner[k] = o;
            this.shade[k] = 1 - dist[k] / L;
          }
        }
      }

    const full = canvas(1, 1);
    render(full, { ...scenes.cast, solid: undefined }, g, dpr, dev);
    this.shadow = this.layer();
    this.shadow.getContext("2d")!.drawImage(full, -c0 * dev, -r0 * dev);
    this.faces = this.layer((ctx) => {
      ctx.fillStyle = g.pal.ink;
      this.glyphs.forEach((gl) => gl.draw(ctx));
    });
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

  // Average shadow density over a rectangle, counting the letter itself as solid.
  sample(x: number, y: number, w: number, h: number) {
    let sum = 0;
    let n = 0;
    let own = 0;
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        const k = this.at(x + ((i + 0.5) * w) / 3, y + ((j + 0.5) * h) / 3);
        n++;
        if (k < 0 || this.owner[k] < 0) continue;
        if (this.inside[k] < 0) own++;
        sum += this.inside[k] >= 0 ? 1 : this.shade[k];
      }
    return own ? sum / n : 0;
  }

  // The letter under a point. With `shadow`, its shadow counts too.
  pick(x: number, y: number, shadow = false, slack = 6): number {
    const k = this.at(x, y);
    if (k >= 0 && this.inside[k] >= 0) return this.inside[k];
    let best = -1;
    let bd = Infinity;
    for (const g of this.glyphs) {
      const d = Math.hypot(Math.max(g.x - x, 0, x - g.x - g.w), Math.max(g.y - y, 0, y - g.y - g.h));
      if (d <= slack && d < bd) {
        bd = d;
        best = g.i;
      }
    }
    if (best < 0 && shadow && k >= 0 && this.shade[k] > 0.1) return this.owner[k];
    return best;
  }

  near(x: number, y: number, slack: number) {
    return this.glyphs.some((g) => x > g.x - slack && x < g.x + g.w + slack && y > g.y - slack && y < g.y + g.h + slack);
  }

  // Removes the gap around every letter from a background layer.
  knockout(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
    ctx.fillStyle = ctx.strokeStyle = "#000";
    for (const g of this.glyphs) {
      g.draw(ctx, this.gap);
      g.draw(ctx);
    }
    ctx.restore();
  }
}
