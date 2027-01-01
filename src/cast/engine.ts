import { rgb, type Palette } from "./color";

export type Box = { x: number; y: number; w: number; h: number };
type Colors = (keyof Palette)[];

const BAYER = (() => {
  let m = [[0]];
  while (m.length < 8) {
    const n = m.length;
    const next = Array.from({ length: n * 2 }, () => new Array<number>(n * 2));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    m = next;
  }
  return Float32Array.from(m.flat(), (v) => (v + 0.5) / 64);
})();

const bayer = (x: number, y: number) => BAYER[((y & 7) << 3) | (x & 7)];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export type Mark = { lines: string[]; stretch?: CanvasFontStretch; weight?: number; track?: number; lead?: number };

export type Glyph = { ch: string; x: number; y: number; line: number; font: (ctx: CanvasRenderingContext2D) => void };

// Draws the wordmark so its ink exactly fills the box width, aligned inside the box.
export function drawMark(
  ctx: CanvasRenderingContext2D,
  family: string,
  box: Box,
  { lines, stretch = "expanded", weight = 800, track = -0.02, lead = 0.12 }: Mark,
  align: { x?: number; y?: number } = {},
  outline = 0,
  glyphs?: Glyph[],
) {
  const set = (size: number) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fontStretch = stretch;
    ctx.letterSpacing = `${track * size}px`;
    ctx.textBaseline = "alphabetic";
  };
  set(200);
  const ms = lines.map((l) => ctx.measureText(l));
  const cap = ms[0].actualBoundingBoxAscent / 200;
  const widths = ms.map((m) => (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 200);
  const total = cap * lines.length + cap * lead * (lines.length - 1);
  const size = Math.min(box.w / Math.max(...widths), box.h / total);
  set(size);
  const h = total * size;
  const top = box.y + (box.h - h) * (align.y ?? 1);
  let left = Infinity;
  let right = -Infinity;
  lines.forEach((l, i) => {
    const m = ctx.measureText(l);
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const x = box.x + (box.w - w) * (align.x ?? 0);
    left = Math.min(left, x);
    right = Math.max(right, x + w);
    const bx = x + m.actualBoundingBoxLeft;
    const by = top + cap * size * (1 + i * (1 + lead));
    if (outline) {
      ctx.lineJoin = "round";
      ctx.lineWidth = outline * 2;
      ctx.strokeText(l, bx, by);
    }
    ctx.fillText(l, bx, by);
    if (glyphs)
      [...l].forEach((ch, k) => {
        // Measuring with the next glyph included keeps kerning in the offset.
        const off = k ? ctx.measureText(l.slice(0, k + 1)).width - ctx.measureText(ch).width : 0;
        glyphs.push({ ch, x: bx + off, y: by, line: i, font: (c) => {
          c.font = `${weight} ${size}px ${family}`;
          c.fontStretch = stretch;
          c.letterSpacing = `${track * size}px`;
          c.textBaseline = "alphabetic";
        } });
      });
  });
  return { x: left, y: top, w: right - left, h, size };
}

export type Scene = {
  // Size of one dither cell in CSS pixels.
  cell: number;
  narrowCell?: number;
  // Palette entries the grid indexes into; index 0 in the grid is transparent.
  colors: Colors;
  paint: (g: Grid) => void;
  // Smooth solid shapes drawn above the dots, in CSS pixels.
  solid?: (ctx: CanvasRenderingContext2D, g: Grid) => void;
  // Outlines the solid lettering so the dots behind it are cleared away,
  // which keeps the wordmark separate from its shadow.
  clear?: (ctx: CanvasRenderingContext2D, g: Grid, gap: number) => void;
};

export class Grid {
  data: Uint8Array;
  constructor(
    public cols: number,
    public rows: number,
    public cell: number,
    public w: number,
    public h: number,
    public narrow: boolean,
    public boxes: Record<string, Box>,
    public family: string,
    public pal: Palette,
  ) {
    this.data = new Uint8Array(cols * rows);
  }

  // Fills each cell from a function of its CSS-pixel center.
  each(fn: (x: number, y: number, i: number, t: number, cx: number, cy: number) => number) {
    const { cols, rows, cell, data } = this;
    for (let cy = 0; cy < rows; cy++)
      for (let cx = 0; cx < cols; cx++) {
        const i = cy * cols + cx;
        data[i] = fn((cx + 0.5) * cell, (cy + 0.5) * cell, i, bayer(cx, cy), cx, cy);
      }
  }

  // Rasterizes shapes at cell resolution and returns coverage per cell.
  mask(draw: (ctx: CanvasRenderingContext2D) => void): Float32Array {
    const c = document.createElement("canvas");
    c.width = this.cols;
    c.height = this.rows;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.scale(1 / this.cell, 1 / this.cell);
    ctx.fillStyle = ctx.strokeStyle = "#fff";
    draw(ctx);
    const px = ctx.getImageData(0, 0, this.cols, this.rows).data;
    const out = new Float32Array(this.cols * this.rows);
    for (let i = 0; i < out.length; i++) out[i] = px[i * 4 + 3] / 255;
    return out;
  }
}

export function render(canvas: HTMLCanvasElement, scene: Scene, g: Grid, dpr: number, dev: number) {
  const small = document.createElement("canvas");
  small.width = g.cols;
  small.height = g.rows;
  const sctx = small.getContext("2d")!;
  const img = sctx.createImageData(g.cols, g.rows);
  const lut = scene.colors.map((k) => rgb(g.pal[k]));
  for (let i = 0; i < g.data.length; i++) {
    const v = g.data[i];
    if (!v) continue;
    const c = lut[v - 1];
    img.data[i * 4] = c[0];
    img.data[i * 4 + 1] = c[1];
    img.data[i * 4 + 2] = c[2];
    img.data[i * 4 + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);

  const W = g.cols * dev;
  const H = g.rows * dev;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  canvas.style.width = `${W / dpr}px`;
  canvas.style.height = `${H / dpr}px`;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, W, H);
  if (scene.clear) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    scene.clear(ctx, g, g.narrow ? 4 : Math.max(5, g.w / 220));
    ctx.restore();
  }
  if (scene.solid) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.solid(ctx, g);
    ctx.restore();
  }
}

// Shows a finished frame through a bitmap canvas. Unlike a live 2D canvas, it
// costs nothing to keep on screen while the rest of the page animates.
const latest = new WeakMap<HTMLCanvasElement, number>();
export function present(canvas: HTMLCanvasElement, frame: HTMLCanvasElement, done?: () => void) {
  const id = (latest.get(canvas) ?? 0) + 1;
  latest.set(canvas, id);
  const { width, height } = frame;
  const fit = () => {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    canvas.style.width = frame.style.width;
    canvas.style.height = frame.style.height;
  };
  const out = typeof createImageBitmap === "function" ? canvas.getContext("bitmaprenderer") : null;
  if (!out) {
    fit();
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(frame, 0, 0);
    done?.();
    return;
  }
  createImageBitmap(frame).then((bm) => {
    if (latest.get(canvas) !== id) return bm.close();
    fit();
    out.transferFromImageBitmap(bm);
    done?.();
  });
}

// A dither ramp that runs from solid to empty, used for rules and hover fills.
export function ramp(color: string, cols: number, rows: number, from = 1, to = 0, hold = 0): string {
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const u = clamp((x / (cols - 1) - hold) / (1 - hold));
      if (bayer(x, y) < from + (to - from) * u) ctx.fillRect(x, y, 1, 1);
    }
  return `url(${c.toDataURL()})`;
}
