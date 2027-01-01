import { clamp } from "./engine";
import { canvas, hash, MONO, type Scene } from "./scene";

type State = "busy" | "hold" | "rest";

export type Effect = {
  // Whether the pointer at this point (region coordinates) engages the effect.
  over: (x: number, y: number) => boolean;
  point: (x: number, y: number) => void;
  leave: () => void;
  // Advances and shows one frame. "busy" needs the next frame, "hold" none
  // until input, and "rest" ends the effect.
  frame: (dt: number) => State;
};

const BLACK = "#0b0b0f";
// Characters drawn once, one row per color, so each frame only copies them.
class Atlas {
  img: HTMLCanvasElement;
  w: number;
  h: number;
  index = new Map<string, number>();
  count: number;
  constructor(set: string, colors: string[], size: number, weight = 700) {
    const list = [...new Set(set)];
    this.count = list.length;
    this.w = Math.ceil(size * 0.9);
    this.h = Math.ceil(size * 1.4);
    this.img = canvas(this.w * list.length, this.h * colors.length);
    const ctx = this.img.getContext("2d")!;
    ctx.font = `${weight} ${size}px ${MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    colors.forEach((color, row) => {
      ctx.fillStyle = color;
      list.forEach((ch, i) => {
        this.index.set(ch, i);
        ctx.fillText(ch, (i + 0.5) * this.w, (row + 0.5) * this.h);
      });
    });
  }
  draw(ctx: CanvasRenderingContext2D, i: number, row: number, x: number, y: number, k = 1) {
    const { w, h } = this;
    if (k === 1) ctx.drawImage(this.img, i * w, row * h, w, h, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    else ctx.drawImage(this.img, i * w, row * h, w, h, x - (w * k) / 2, y - (h * k) / 2, w * k, h * k);
  }
}

type Spec = {
  // Cell size and reach in CSS pixels.
  cw: number;
  ch: number;
  R: number;
  // Share of the reach held at full strength.
  core?: number;
  // Seconds for a cell to fade once passed, and for its churn to settle.
  fade: number;
  cool: number;
  // Character changes per second at full churn.
  rate?: number;
  // What a cell holds. Zero leaves it out.
  fill: (x: number, y: number, c: number, r: number) => number;
  paint: (ctx: CanvasRenderingContext2D, f: Field) => void;
};

// A grid of cells lit by the pointer. Sizes and positions here are device pixels.
class Field {
  cw: number;
  ch: number;
  cols: number;
  rows: number;
  val: Float32Array;
  // Strength, remaining churn, per-cell noise and how often a cell has changed.
  level: Float32Array;
  heat: Float32Array;
  noise: Float32Array;
  gen: Uint32Array;
  // Cells currently lit.
  lit: number[] = [];
  constructor(s: Scene, spec: Spec) {
    this.cw = Math.max(2, Math.round(spec.cw * s.dpr));
    this.ch = Math.max(2, Math.round(spec.ch * s.dpr));
    this.cols = Math.ceil((s.w * s.dpr) / this.cw);
    this.rows = Math.ceil((s.h * s.dpr) / this.ch);
    const n = this.cols * this.rows;
    this.val = new Float32Array(n);
    this.level = new Float32Array(n);
    this.heat = new Float32Array(n);
    this.noise = new Float32Array(n);
    this.gen = new Uint32Array(n);
    const h = this.ch / s.dpr;
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++) {
        const k = r * this.cols + c;
        this.noise[k] = hash(c, r, 7);
        this.gen[k] = Math.floor(hash(c, r, 3) * 1000);
        this.val[k] = spec.fill(this.x(k) / s.dpr, r * h, c, r);
      }
  }
  x(k: number) {
    return (k % this.cols) * this.cw;
  }
  y(k: number) {
    return ((k / this.cols) | 0) * this.ch;
  }
  cx(k: number) {
    return this.x(k) + this.cw / 2;
  }
  cy(k: number) {
    return this.y(k) + this.ch / 2;
  }
}

// Distance from a point to a segment.
function seg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const [vx, vy] = [bx - ax, by - ay];
  const l = vx * vx + vy * vy;
  const t = l ? clamp(((px - ax) * vx + (py - ay) * vy) / l) : 0;
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
}

function field(s: Scene, host: HTMLElement, still: boolean, spec: Spec): Effect {
  const f = new Field(s, spec);
  const { dpr } = s;
  const R = spec.R * dpr;
  const core = spec.core ?? 0.35;
  const rate = spec.rate ?? 16;

  // Everything outside the letters.
  const mask = s.layer((ctx) => {
    ctx.fillStyle = ctx.strokeStyle = "#000";
    ctx.fillRect(0, 0, s.w + 1, s.h + 1);
    ctx.globalCompositeOperation = "destination-out";
    for (const g of s.glyphs) {
      // A hairline covers the antialiased edge of the letter beneath.
      g.draw(ctx, 0.6);
      g.draw(ctx);
    }
  });

  const c = s.layer();
  Object.assign(c.style, { left: `${s.ox}px`, top: `${s.oy}px`, width: `${c.width / dpr}px`, height: `${c.height / dpr}px` });
  host.append(c);
  const ctx = c.getContext("2d")!;

  const strength = (k: number, ax: number, ay: number, bx: number, by: number) => {
    const d = seg(f.cx(k), f.cy(k), ax, ay, bx, by) / R;
    return d >= 1 ? 0 : clamp((1 - d) / (1 - core));
  };
  const each = (ax: number, ay: number, bx: number, by: number, fn: (k: number) => void) => {
    const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) / f.cw) - 1);
    const c1 = Math.min(f.cols - 1, Math.ceil((Math.max(ax, bx) + R) / f.cw));
    const r0 = Math.max(0, Math.floor((Math.min(ay, by) - R) / f.ch));
    const r1 = Math.min(f.rows - 1, Math.ceil((Math.max(ay, by) + R) / f.ch));
    for (let r = r0; r <= r1; r++)
      for (let q = c0; q <= c1; q++) {
        const k = r * f.cols + q;
        if (f.val[k]) fn(k);
      }
  };
  const over = (x: number, y: number) => {
    let hit = false;
    const [px, py] = [x * dpr, y * dpr];
    each(px, py, px, py, (k) => {
      if (!hit && strength(k, px, py, px, py) > 0.3) hit = true;
    });
    return hit;
  };

  let [x, y, px, py] = [0, 0, 0, 0];
  let on = false;
  let fresh = true;
  let dirty: number[] | null = null;
  const clear = () => {
    if (dirty) ctx.clearRect(dirty[0], dirty[1], dirty[2], dirty[3]);
    dirty = null;
  };

  return {
    over,
    point(nx, ny) {
      on = over(nx, ny);
      x = nx * dpr;
      y = ny * dpr;
      if (fresh || still) {
        px = x;
        py = y;
      }
    },
    leave() {
      on = false;
      fresh = true;
    },
    frame(dt) {
      const moved = fresh ? 0 : Math.hypot(x - px, y - py);
      // A long jump starts over at the new spot.
      if (moved > R * 4) {
        px = x;
        py = y;
      }
      const stir = fresh ? 1 : clamp((moved / R) * 5);
      const { level, heat, noise, gen } = f;
      const lit: number[] = [];
      let busy = false;

      for (const k of f.lit) {
        const to = on ? strength(k, x, y, x, y) : 0;
        if (still) level[k] = to;
        else {
          level[k] = Math.max(to, level[k] - (dt / spec.fade) * (0.75 + noise[k] * 0.5));
          const h = heat[k];
          if (h > 0) {
            if (Math.random() < dt * rate * (0.3 + h)) gen[k]++;
            heat[k] = Math.max(0, h - (dt / spec.cool) * (0.7 + noise[k] * 0.6));
          }
        }
        if (level[k] > 0) {
          lit.push(k);
          if (level[k] > to || heat[k] > 0) busy = true;
        } else heat[k] = 0;
      }
      if (on)
        each(px, py, x, y, (k) => {
          const v = strength(k, px, py, x, y);
          if (v <= 0) return;
          if (level[k] <= 0) {
            lit.push(k);
            if (!still) heat[k] = Math.max(heat[k], 0.6 + 0.4 * noise[k]);
            busy = busy || !still;
          }
          if (v > level[k]) level[k] = v;
          if (!still && stir > 0) {
            heat[k] = Math.max(heat[k], Math.min(1, heat[k] + stir * v));
            busy = true;
          }
        });
      f.lit = lit;
      px = x;
      py = y;
      fresh = !on;

      clear();
      if (!lit.length) return "rest";
      let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0];
      for (const k of lit) {
        const [cx, cy] = [f.x(k), f.y(k)];
        if (cx < x0) x0 = cx;
        if (cy < y0) y0 = cy;
        if (cx > x1) x1 = cx;
        if (cy > y1) y1 = cy;
      }
      x0 = Math.max(0, Math.floor(x0 - f.cw));
      y0 = Math.max(0, Math.floor(y0 - f.ch));
      const w = Math.min(c.width, Math.ceil(x1 + f.cw * 2)) - x0;
      const h = Math.min(c.height, Math.ceil(y1 + f.ch * 2)) - y0;
      dirty = [x0, y0, w, h];
      spec.paint(ctx, f);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(mask, x0, y0, w, h, x0, y0, w, h);
      ctx.globalCompositeOperation = "source-over";
      return busy ? "busy" : "hold";
    },
  };
}

// Whether any part of a cell touches a letter.
const touches = (s: Scene, cw: number, ch: number) => (x: number, y: number) => {
  const [n, m] = [Math.ceil(cw / s.cell), Math.ceil(ch / s.cell)];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const k = s.at(x + (i * cw) / n, y + (j * ch) / m);
      if (k >= 0 && s.inside[k] >= 0) return 1;
    }
  return 0;
};

// Bits grow toward the pointer and flip as it passes.
export function binary(s: Scene, host: HTMLElement, still: boolean): Effect {
  const size = Math.round(clamp(s.H / 22, 7, 12));
  const [cw, ch] = [Math.round(size * 0.68), size];
  const a = new Atlas("01", [BLACK, s.g.pal.bg], size * s.dpr);
  return field(s, host, still, {
    cw, ch, R: clamp(s.H * 0.155, 24, 40), core: 0.5, fade: 0.22, cool: 0.2, rate: 16,
    fill: touches(s, cw, ch),
    paint(ctx, f) {
      for (const k of f.lit) {
        const l = f.level[k];
        ctx.globalAlpha = Math.min(1, l * 2.2);
        a.draw(ctx, f.gen[k] & 1, f.heat[k] > 0.55 ? 1 : 0, f.cx(k), f.cy(k), l >= 1 ? 1 : 0.7 + 0.3 * Math.sqrt(l));
      }
    },
  });
}
