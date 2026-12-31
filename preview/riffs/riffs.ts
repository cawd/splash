import { hex, rgb, type RGB } from "@/dither/color";
import { clamp } from "@/dither/engine";
import { canvas, hash, MONO, type Glyph, type Scene } from "./scene";

type State = "busy" | "tick" | "hold" | "rest";

export type Riff = {
  // Whether the pointer at this point (region coordinates) engages the effect.
  over: (x: number, y: number) => boolean;
  point: (x: number, y: number) => void;
  leave: () => void;
  // Advances and shows one frame. "busy" needs the next frame, "tick" only
  // occasional ones, "hold" none until input, and "rest" ends the effect.
  frame: (dt: number) => State;
};

const BLACK = "#0b0b0f";
const WHITE = "#f6f8ff";

const approach = (v: number, to: number, dt: number, dur: number) => (v < to ? Math.min(to, v + dt / dur) : Math.max(to, v - dt / dur));
const ease = (t: number) => t * t * (3 - 2 * t);
const typeSize = (s: Scene) => clamp(s.H / 17, 8, 15);

function font(ctx: CanvasRenderingContext2D, size: number, weight = 500) {
  ctx.font = `${weight} ${size}px ${MONO}`;
  ctx.letterSpacing = "0px";
  ctx.fontStretch = "normal";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
}

// A canvas placed in the live layer, in region coordinates.
function place(s: Scene, host: HTMLElement, c: HTMLCanvasElement, x = 0, y = 0) {
  Object.assign(c.style, { left: `${s.ox + x}px`, top: `${s.oy + y}px`, width: `${c.width / s.dpr}px`, height: `${c.height / s.dpr}px` });
  host.append(c);
  return c;
}
const fade = (c: HTMLElement, a: number) => {
  c.style.opacity = a >= 1 ? "" : a.toFixed(3);
};

// One fade value per letter, or a single shared one.
function fader(still: boolean, n: number, pick: (x: number, y: number) => number, draw: (a: number[], tick: number) => void): Riff {
  const a = new Array<number>(n).fill(0);
  let on = -1;
  let t = 0;
  return {
    over: (x, y) => pick(x, y) >= 0,
    point: (x, y) => (on = pick(x, y)),
    leave: () => (on = -1),
    frame(dt) {
      t += dt;
      let busy = false;
      for (let i = 0; i < n; i++) {
        const to = i === on ? 1 : 0;
        a[i] = still ? to : approach(a[i], to, dt, to ? 0.25 : 0.35);
        if (a[i] !== to) busy = true;
      }
      if (a.every((v) => v === 0)) return "rest";
      draw(a.map(ease), still ? 0 : Math.floor(t * 5));
      return busy ? "busy" : still ? "hold" : "tick";
    },
  };
}

type Box = { x: number; y: number; w: number; h: number };

// A grid of characters covering a rectangle. A few characters change on each tick.
function chars(ctx: CanvasRenderingContext2D, b: Box, size: number, set: string, tick: number, churn: number) {
  font(ctx, size, 600);
  const cw = size * 0.68;
  const ch = size * 1.08;
  for (let r = Math.floor(b.y / ch); r * ch < b.y + b.h; r++)
    for (let c = Math.floor(b.x / cw); c * cw < b.x + b.w; c++) {
      const gen = Math.floor(tick * churn + hash(c, r, 1));
      ctx.globalAlpha = 0.45 + 0.55 * hash(c, r, 99);
      ctx.fillText(set[Math.floor(hash(c, r, gen + 2) * set.length)], (c + 0.5) * cw, (r + 0.5) * ch);
    }
  ctx.globalAlpha = 1;
}

// 1. The hovered letter fills with white digits on black.
function digits(s: Scene, host: HTMLElement, still: boolean): Riff {
  const tiles = s.glyphs.map((g: Glyph) => {
    const x = Math.floor(g.x) - 2;
    const y = Math.floor(g.y) - 2;
    const c = place(s, host, canvas((g.w + 4) * s.dpr, (g.h + 4) * s.dpr), x, y);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(s.dpr, 0, 0, s.dpr, -x * s.dpr, -y * s.dpr);
    return { g, c, ctx, tick: -1 };
  });
  return fader(still, tiles.length, (x, y) => s.pick(x, y), (a, tick) => {
    tiles.forEach((t, i) => {
      fade(t.c, a[i]);
      if (a[i] === 0 || t.tick === tick) return;
      t.tick = tick;
      const { ctx, g } = t;
      ctx.globalCompositeOperation = "source-over";
      // A hairline stroke covers the antialiased edge of the white letter beneath.
      ctx.fillStyle = ctx.strokeStyle = BLACK;
      g.draw(ctx, 0.6);
      g.draw(ctx);
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = WHITE;
      chars(ctx, g, typeSize(s), "0123456789", tick, 0.12);
    });
  });
}

// 2. Hovering the wordmark keeps the shadow's shape and draws it in ASCII.
function ascii(s: Scene, host: HTMLElement, still: boolean): Riff {
  const ramp = ".:-=+*#%@";
  const size = clamp(s.H / 19, 8, 14);
  const cw = size * 0.64;
  const ch = size * 0.98;
  const [p, q] = [rgb(s.g.pal.accent), rgb(s.g.pal.mute)];
  // Characters carry less ink than dots, so they lean toward the lighter tone.
  const tone = hex(p.map((v, i) => v + (q[i] - v) * 0.4) as RGB);
  const cells: [number, number, number][] = [];
  for (let r = 0; r * ch < s.h; r++)
    for (let c = 0; c * cw < s.w; c++) {
      const v = s.sample(c * cw, r * ch, cw, ch);
      if (v >= 0.05) cells.push([c, r, v]);
    }
  // A few pre-drawn variants, so the slow shimmer costs nothing per frame.
  const variants = [0, 1, 2].slice(0, still ? 1 : 3).map((k) =>
    s.layer((ctx) => {
      font(ctx, size, 700);
      ctx.fillStyle = tone;
      for (const [c, r, v] of cells) {
        const gen = hash(c, r, 5) < 0.15 ? k : 0;
        const j = (hash(c, r, gen) - 0.5) * 1.5;
        ctx.globalAlpha = 0.35 + 0.65 * v;
        ctx.fillText(ramp[clamp(Math.round(1 + v * (ramp.length - 2) + j), 0, ramp.length - 1)], (c + 0.5) * cw, (r + 0.5) * ch);
      }
      s.knockout(ctx);
    }),
  );
  const shadow = place(s, host, s.shadow);
  variants.forEach((v) => place(s, host, v));
  place(s, host, s.faces);
  return fader(still, 1, (x, y) => (s.pick(x, y, true) >= 0 ? 0 : -1), ([a], tick) => {
    fade(shadow, 1 - a);
    const k = Math.floor(tick / 2) % variants.length;
    variants.forEach((v, i) => fade(v, i === k ? a : 0));
  });
}

// A small soft-edged window that follows the pointer. Only its own pixels are redrawn.
function lens(s: Scene, host: HTMLElement, still: boolean, R: number, paint: (b: CanvasRenderingContext2D, box: Box, tick: number) => void, ticks = false, behind = false): Riff {
  const c = place(s, host, canvas((R * 2 + 2) * s.dpr, (R * 2 + 2) * s.dpr));
  c.style.willChange = "transform";
  const span = c.width / s.dpr;
  const b = c.getContext("2d")!;
  if (behind) place(s, host, s.faces);
  let [x, y, tx, ty, a, t] = [0, 0, 0, 0, 0, 0];
  let on = false;
  const over = (px: number, py: number) => s.near(px, py, R * 0.4) || s.pick(px, py, true) >= 0;
  return {
    over,
    point(px, py) {
      on = over(px, py);
      if (!on) return;
      tx = px;
      ty = py;
      if (a === 0 || still) {
        x = px;
        y = py;
      }
    },
    leave: () => (on = false),
    frame(dt) {
      t += dt;
      const to = on ? 1 : 0;
      a = still ? to : approach(a, to, dt, on ? 0.25 : 0.35);
      if (a === 0) return "rest";
      const k = 1 - Math.exp(-16 * dt);
      x += (tx - x) * k;
      y += (ty - y) * k;
      const e = ease(a);
      const r = R * (0.7 + 0.3 * e);
      const x0 = Math.round((x - span / 2) * s.dpr) / s.dpr;
      const y0 = Math.round((y - span / 2) * s.dpr) / s.dpr;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = "source-over";
      b.clearRect(0, 0, c.width, c.height);
      b.setTransform(s.dpr, 0, 0, s.dpr, -x0 * s.dpr, -y0 * s.dpr);
      paint(b, { x: x0, y: y0, w: span, h: span }, still ? 0 : Math.floor(t * 5));
      b.globalCompositeOperation = "destination-in";
      const grad = b.createRadialGradient(x, y, r * 0.55, x, y, r);
      grad.addColorStop(0, "#000");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      b.fillStyle = grad;
      b.fillRect(x0, y0, span, span);
      c.style.transform = `translate(${x0}px,${y0}px)`;
      fade(c, e);
      if (a !== to || Math.abs(tx - x) + Math.abs(ty - y) > 0.3) return "busy";
      return ticks && !still ? "tick" : "hold";
    },
  };
}

// Copies the part of a full layer that falls inside the window.
function blit(s: Scene, b: CanvasRenderingContext2D, src: HTMLCanvasElement, box: Box) {
  const x = Math.max(0, box.x);
  const y = Math.max(0, box.y);
  const w = Math.min(s.w, box.x + box.w) - x;
  const h = Math.min(s.h, box.y + box.h) - y;
  if (w > 0 && h > 0) b.drawImage(src, x * s.dpr, y * s.dpr, w * s.dpr, h * s.dpr, x, y, w, h);
}

// 3. A small lens follows the pointer and shows black binary digits inside the letters.
function binary(s: Scene, host: HTMLElement, still: boolean): Riff {
  const size = typeSize(s);
  return lens(s, host, still, clamp(s.H * 0.55, 60, 150), (b, box, tick) => {
    blit(s, b, s.faces, box);
    b.globalCompositeOperation = "source-atop";
    b.fillStyle = BLACK;
    chars(b, box, size, "01", tick, 0.2);
  }, true);
}

// Replaces the background inside the lens, keeping the letters on top.
function backdrop(s: Scene, host: HTMLElement, still: boolean, R: number, paint: (ctx: CanvasRenderingContext2D) => void): Riff {
  const alt = s.layer((ctx) => {
    paint(ctx);
    s.knockout(ctx);
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = s.g.pal.bg;
    ctx.fillRect(0, 0, s.w, s.h);
  });
  return lens(s, host, still, R, (b, box) => blit(s, b, alt, box), false, true);
}

const CODE = [
  "const cawd = { motto: 'creativity first' };",
  "export function build(idea) {",
  "  const draft = sketch(idea);",
  "  for (const step of draft) refine(step);",
  "  return ship(draft, { soon: true });",
  "}",
  "// inspired by everyday things",
  "if (curious) await explore(path);",
  "let next = projects.map((p) => p.open());",
  "while (making) { try { iterate(); } catch {} }",
];

// 4. Lines of code surface behind the letters around the pointer.
function code(s: Scene, host: HTMLElement, still: boolean): Riff {
  const size = clamp(s.H / 18, 8, 14);
  const ch = size * 1.35;
  return backdrop(s, host, still, clamp(s.H * 0.75, 80, 200), (ctx) => {
    font(ctx, size, 500);
    ctx.textAlign = "left";
    ctx.fillStyle = s.g.pal.ink;
    ctx.globalAlpha = 0.5;
    const line = CODE.join("   ") + "   ";
    for (let r = 0; r * ch < s.h; r++) {
      const off = Math.floor(hash(r, 4) * line.length);
      ctx.fillText((line.slice(off) + line.repeat(4)).slice(0, Math.ceil(s.w / (size * 0.55))), 0, (r + 0.5) * ch);
    }
  });
}

// 5. Around the pointer, the fine dither of the shadow opens into halftone dots.
function halftone(s: Scene, host: HTMLElement, still: boolean): Riff {
  const step = clamp(s.H / 20, 6, 13);
  return backdrop(s, host, still, clamp(s.H * 0.7, 70, 180), (ctx) => {
    ctx.fillStyle = s.g.pal.accent;
    ctx.beginPath();
    for (let r = 0; r * step < s.h; r++)
      for (let c = 0; c * step < s.w; c++) {
        const px = (c + (r % 2) * 0.5) * step;
        const py = r * step;
        const v = s.sample(px - step / 2, py - step / 2, step, step);
        if (v < 0.05) continue;
        const rad = step * 0.56 * Math.sqrt(v);
        ctx.moveTo(px + rad, py);
        ctx.arc(px, py, rad, 0, Math.PI * 2);
      }
    ctx.fill();
  });
}

export const riffs = { digits, ascii, binary, code, halftone };
export type RiffName = keyof typeof riffs;
