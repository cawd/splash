import { hex, rgb, type RGB } from "@/dither/color";
import { clamp } from "@/dither/engine";
import { canvas, hash, MONO, type Scene } from "./scene";

type State = "busy" | "hold" | "rest";

export type Riff = {
  // Whether the pointer at this point (region coordinates) engages the effect.
  over: (x: number, y: number) => boolean;
  point: (x: number, y: number) => void;
  leave: () => void;
  // Advances and shows one frame. "busy" needs the next frame, "hold" none
  // until input, and "rest" ends the effect.
  frame: (dt: number) => State;
};

const BLACK = "#0b0b0f";
const WHITE = "#f6f8ff";

const mix = (a: string, b: string, t: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return hex(p.map((v, i) => v + (q[i] - v) * t) as RGB);
};
const ramp = (a: string, b: string, n: number) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
// Whole pixels keep the small characters crisp.
const typeSize = (s: Scene) => Math.round(clamp(s.H / 25, 6, 10));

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
  // Horizontal and vertical stretch of the reach.
  sx?: number;
  sy?: number;
  // Seconds for a cell to fade once passed, and for its churn to settle.
  fade: number;
  cool: number;
  // Character changes per second at full churn.
  rate?: number;
  stagger?: boolean;
  // Confined to the letters, or to the background around them.
  inside: boolean;
  // What a cell holds. Zero leaves it out.
  fill: (x: number, y: number, c: number, r: number) => number;
  // Optional reshaping of the reach for one cell.
  shape?: (dx: number, dy: number, d: number) => number;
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
  stagger: boolean;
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
    this.stagger = !!spec.stagger;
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
    const r = (k / this.cols) | 0;
    return (k % this.cols) * this.cw + (this.stagger && r % 2 ? this.cw / 2 : 0);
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
  // A pseudo-random pick that changes whenever the cell churns.
  pick(k: number, n: number, salt = 0) {
    return Math.floor(hash(k, this.gen[k], salt) * n);
  }
}

// Distance from a point to a segment.
function seg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const [vx, vy] = [bx - ax, by - ay];
  const l = vx * vx + vy * vy;
  const t = l ? clamp(((px - ax) * vx + (py - ay) * vy) / l) : 0;
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
}

function field(s: Scene, host: HTMLElement, still: boolean, spec: Spec): Riff {
  const f = new Field(s, spec);
  const { dpr } = s;
  const R = spec.R * dpr;
  const core = spec.core ?? 0.35;
  const sx = spec.sx ?? 1;
  const sy = spec.sy ?? 1;
  const rate = spec.rate ?? 16;
  const wide = R * Math.max(1, sx) * (spec.shape ? 2 : 1);

  // Everything outside the area the effect may paint.
  const mask = s.layer((ctx) => {
    ctx.fillStyle = ctx.strokeStyle = "#000";
    if (spec.inside) {
      ctx.fillRect(0, 0, s.w + 1, s.h + 1);
      ctx.globalCompositeOperation = "destination-out";
      for (const g of s.glyphs) {
        // A hairline covers the antialiased edge of the letter beneath.
        g.draw(ctx, 0.6);
        g.draw(ctx);
      }
    } else
      for (const g of s.glyphs) {
        g.draw(ctx, s.gap);
        g.draw(ctx);
      }
  });

  const c = s.layer();
  Object.assign(c.style, { left: `${s.ox}px`, top: `${s.oy}px`, width: `${c.width / dpr}px`, height: `${c.height / dpr}px` });
  host.append(c);
  const ctx = c.getContext("2d")!;

  const strength = (k: number, ax: number, ay: number, bx: number, by: number) => {
    const [x, y] = [f.cx(k), f.cy(k)];
    let d = seg(x / sx, y / sy, ax / sx, ay / sy, bx / sx, by / sy);
    d /= R;
    if (spec.shape) d = spec.shape((x - bx) / R, (y - by) / R, d);
    return d >= 1 ? 0 : clamp((1 - d) / (1 - core));
  };
  const each = (ax: number, ay: number, bx: number, by: number, fn: (k: number) => void) => {
    const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - wide) / f.cw) - 1);
    const c1 = Math.min(f.cols - 1, Math.ceil((Math.max(ax, bx) + wide) / f.cw));
    const r0 = Math.max(0, Math.floor((Math.min(ay, by) - R * sy) / f.ch));
    const r1 = Math.min(f.rows - 1, Math.ceil((Math.max(ay, by) + R * sy) / f.ch));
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

// Covers the resting shadow beneath the lit cells.
function cover(ctx: CanvasRenderingContext2D, f: Field, color: string, alpha: (k: number) => number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const k of f.lit) {
    const a = alpha(k);
    if (a <= 0) continue;
    if (a >= 1) {
      ctx.rect(Math.floor(f.x(k)), f.y(k), f.cw, f.ch);
      continue;
    }
    ctx.globalAlpha = a;
    const [x, y] = [Math.floor(f.x(k)), f.y(k)];
    ctx.fillRect(x, y, f.cw, f.ch);
  }
  ctx.globalAlpha = 1;
  ctx.fill();
}

// 1. A patch of white digits on black follows the pointer through the letters.
function digits(s: Scene, host: HTMLElement, still: boolean): Riff {
  const size = typeSize(s);
  const [cw, ch] = [Math.round(size * 0.7), size + 1];
  const a = new Atlas("0123456789", [WHITE], size * s.dpr);
  const shown = (f: Field, k: number) => f.level[k] > 0.1 + f.noise[k] * 0.25;
  return field(s, host, still, {
    cw, ch, R: clamp(s.H * 0.3, 40, 78), core: 0.5, fade: 0.16, cool: 0.2, rate: 22, inside: true,
    fill: touches(s, cw, ch),
    paint(ctx, f) {
      cover(ctx, f, BLACK, (k) => (shown(f, k) ? 1 : 0));
      for (const k of f.lit) {
        if (!shown(f, k)) continue;
        ctx.globalAlpha = Math.min(1, 0.5 + f.level[k] * 0.5 + f.heat[k] * 0.3);
        a.draw(ctx, f.pick(k, 10), 0, f.cx(k), f.cy(k));
      }
    },
  });
}

// 2. The shadow close around the pointer turns into small ASCII characters.
function ascii(s: Scene, host: HTMLElement, still: boolean): Riff {
  const set = ".:-=+*#%@";
  const { pal } = s.g;
  // Whole pixels keep the small characters crisp.
  const size = Math.round(clamp(s.H / 27, 6, 10));
  const [cw, ch] = [Math.max(4, Math.round(size * 0.64)), size];
  const tones = ramp(mix(pal.accent, pal.mute, 0.5), pal.ink, 6);
  const a = new Atlas(set, tones, size * s.dpr);
  const shown = (f: Field, k: number) => f.level[k] > 0.08 + f.noise[k] * 0.25;
  return field(s, host, still, {
    cw, ch, R: clamp(s.H * 0.36, 46, 92), core: 0.45, fade: 0.18, cool: 0.2, rate: 22, inside: false,
    fill: (x, y) => {
      const v = s.sample(x, y, cw, ch);
      return v >= 0.05 ? v : 0;
    },
    paint(ctx, f) {
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      for (const k of f.lit) if (shown(f, k)) ctx.rect(f.x(k), f.y(k), f.cw, f.ch);
      ctx.fill();
      for (const k of f.lit) {
        if (!shown(f, k)) continue;
        const [v, l, h] = [f.val[k], f.level[k], f.heat[k]];
        const j = (hash(k, f.gen[k]) - 0.5) * (1.5 + h * 5);
        const i = clamp(Math.round(1.5 + v * 5 + l * 2.5 + j), 0, set.length - 1);
        ctx.globalAlpha = Math.min(1, 0.65 + 0.4 * v + 0.2 * l);
        a.draw(ctx, i, Math.round(clamp(l * 0.85 + h * 0.3) * 5), f.cx(k), f.cy(k));
      }
    },
  });
}

// 3. Bits grow toward the pointer and flip as it passes.
function binary(s: Scene, host: HTMLElement, still: boolean): Riff {
  const size = Math.round(clamp(s.H / 22, 7, 12));
  const [cw, ch] = [Math.round(size * 0.68), size];
  const a = new Atlas("01", [BLACK, s.g.pal.bg], size * s.dpr);
  return field(s, host, still, {
    cw, ch, R: clamp(s.H * 0.31, 42, 80), core: 0.4, fade: 0.22, cool: 0.2, rate: 16, inside: true,
    fill: touches(s, cw, ch),
    paint(ctx, f) {
      for (const k of f.lit) {
        const l = f.level[k];
        ctx.globalAlpha = Math.min(1, l * 2.2);
        a.draw(ctx, f.gen[k] & 1, f.heat[k] > 0.55 ? 1 : 0, f.cx(k), f.cy(k), l >= 1 ? 1 : 0.55 + 0.45 * Math.sqrt(l));
      }
    },
  });
}

const CODE = [
  "const cawd = { motto: 'creativity first' };",
  "export function build(idea) {",
  "const draft = sketch(idea);",
  "for (const step of draft) refine(step);",
  "return ship(draft, { soon: true });",
  "// inspired by everyday things",
  "if (curious) await explore(path);",
  "let next = projects.map((p) => p.open());",
  "while (making) { try { iterate(); } catch {} }",
];

// 4. Code decodes out of scrambled characters behind the letters, widest on the pointer's line.
function code(s: Scene, host: HTMLElement, still: boolean): Riff {
  const { pal } = s.g;
  // Kept a little larger than the others so it still reads as code.
  const size = Math.round(clamp(s.H / 23, 8, 11));
  const [cw, ch] = [Math.round(size * 0.62), Math.round(size * 1.25)];
  const line = CODE.join("  ") + "  ";
  const noise = "!<>-_/[]{}=+*^?#01";
  const a = new Atlas(noise + line.replace(/ /g, ""), [pal.ink, mix(pal.accent, pal.ink, 0.45)], size * s.dpr, 600);
  const text = (c: number, r: number) => line[(c + Math.floor(hash(r, 4) * line.length)) % line.length];
  const R = clamp(s.H * 0.38, 50, 98);
  const band = (ch * 0.75) / R;
  return field(s, host, still, {
    cw, ch, R, core: 0.45, sx: 1.2, sy: 0.9, fade: 0.2, cool: 0.25, rate: 24, inside: false,
    fill: (x, y) => (s.near(x + cw / 2, y + ch / 2, s.reach * 0.9) ? 1 : 0),
    shape: (dx, dy, d) => (Math.abs(dy) < band ? Math.min(d, Math.abs(dx) / 1.6) : d),
    paint(ctx, f) {
      cover(ctx, f, pal.bg, (k) => f.level[k] * 2.5);
      for (const k of f.lit) {
        const [l, h] = [f.level[k], f.heat[k]];
        const c = k % f.cols;
        const r = (k / f.cols) | 0;
        const real = text(c, r);
        const scrambled = h > 0.25 || (!still && l < 0.18);
        if (real === " " && !scrambled) continue;
        ctx.globalAlpha = Math.min(1, 0.25 + l * 1.1);
        if (scrambled) a.draw(ctx, f.pick(k, noise.length), 1, f.cx(k), f.cy(k));
        else a.draw(ctx, a.index.get(real)!, 0, f.cx(k), f.cy(k));
      }
    },
  });
}

// 5. The shadow's dither swells into halftone dots around the pointer.
function halftone(s: Scene, host: HTMLElement, still: boolean): Riff {
  const { pal } = s.g;
  const step = clamp(s.H / 25, 5, 10);
  const tones = ramp(pal.accent, pal.ink, 8);
  return field(s, host, still, {
    cw: step, ch: step * 0.87, R: clamp(s.H * 0.36, 46, 92), core: 0.3, fade: 0.2, cool: 0.2,
    stagger: true, inside: false,
    fill: (x, y) => {
      const v = s.sample(x, y, step, step * 0.87);
      return v >= 0.04 ? v : 0;
    },
    paint(ctx, f) {
      cover(ctx, f, pal.bg, (k) => f.level[k] * 3);
      const paths = tones.map(() => new Path2D());
      for (const k of f.lit) {
        const [v, l, h] = [f.val[k], f.level[k], f.heat[k]];
        const rad = f.cw * (0.16 + 0.3 * Math.sqrt(v)) * (0.45 + 0.55 * l) * (1 + h * 0.2);
        const [x, y] = [f.cx(k), f.cy(k)];
        const p = paths[Math.round(clamp(l * l * 0.8 + h * 0.25) * 7)];
        p.moveTo(x + rad, y);
        p.arc(x, y, rad, 0, Math.PI * 2);
      }
      paths.forEach((p, i) => {
        ctx.fillStyle = tones[i];
        ctx.fill(p);
      });
    },
  });
}

export const riffs = { digits, ascii, binary, code, halftone };
export type RiffName = keyof typeof riffs;
