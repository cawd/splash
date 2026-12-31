import { clamp, smooth } from "@/dither/engine";
import { REST, type Letter, type World } from "./world";

export type Pt = { x: number; y: number; touch: boolean };

export type Effect = {
  // Whether a press at this point belongs to the effect.
  wants: (p: Pt) => boolean;
  cursor?: string;
  move?: (p: Pt) => void;
  down?: (p: Pt) => void;
  up?: (p: Pt) => void;
  leave?: () => void;
  // Advances and draws one frame. Returns false once everything is at rest.
  frame: (dt: number) => boolean;
};

const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Hover: the pointer becomes the light, and each shadow swings away from it.
function sundial(w: World): Effect {
  const st = w.letters.map(() => ({ a: REST, s: 1 }));
  let light: Pt | null = null;
  let on = false;
  let hold = 0;
  const aim = (p: Pt) => {
    light = p;
    if (w.overMark(p.x, p.y, p.touch ? 20 : 8)) on = true;
    else if (!p.touch && !w.overMark(p.x, p.y, w.letters[0].h * 0.45)) on = false;
  };
  return {
    wants: (p) => p.touch && w.overMark(p.x, p.y, 20),
    move: (p) => (!p.touch || on) && aim(p),
    down: (p) => {
      aim(p);
      hold = 1.2;
    },
    up: (p) => {
      if (p.touch) on = false;
    },
    leave: () => (on = false),
    frame(dt) {
      hold -= dt;
      const live = (on || hold > 0) && light;
      let busy = !!live;
      w.begin();
      for (const l of w.letters) {
        const s = st[l.i];
        let ta = REST;
        let ts = 1;
        if (live) {
          const dx = l.cx - light!.x;
          const dy = l.cy - light!.y;
          const d = Math.hypot(dx, dy) / l.h;
          ta = d < 0.05 ? s.a : Math.atan2(dy, dx);
          ts = w.narrow ? clamp(1.2 + d * 0.6, 1.2, 2.4) / l.reach : clamp(0.7 + d * 0.45, 0.7, 1.5);
        }
        const k = ease(live ? 9 : 5, dt);
        const da = turn(s.a, ta);
        s.a += da * k;
        s.s += (ts - s.s) * k;
        if (Math.abs(da) > 0.004 || Math.abs(ts - s.s) > 0.004) busy = true;
        w.shadow(l, s.a, s.s);
      }
      if (!busy) st.forEach((s) => Object.assign(s, { a: REST, s: 1 }));
      w.faces();
      w.end();
      return busy;
    },
  };
}

// Click: a letter bursts into pixels that dodge the pointer, then fly home.
function burst(w: World): Effect {
  type Bit = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; wait: number; ink: boolean };
  const size = 2;
  const st = w.letters.map(() => ({ bits: [] as Bit[], t: -1 }));
  let ptr: Pt | null = null;
  let held = false;
  const pop = (l: Letter, p: Pt, power = 1) => {
    const s = st[l.i];
    if (s.t < 0) {
      s.bits = [];
      for (let r = 0; r < l.gh; r += size)
        for (let c = 0; c < l.gw; c += size)
          if (l.mask[r * l.gw + c]) {
            const hx = (l.gx + c) * w.cell;
            const hy = (l.gy + r) * w.cell;
            s.bits.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, wait: 0, ink: true });
          }
    }
    s.t = 0;
    for (const b of s.bits) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = Math.hypot(dx, dy) + 1;
      const f = (l.h * rand(2.2, 6.5) * power) / (1 + d / (l.h * 1.2));
      b.vx += (dx / d) * f + rand(-0.6, 0.6) * l.h;
      b.vy += (dy / d) * f + rand(-0.6, 0.6) * l.h;
      b.wait = 0.7 + (d / l.h) * 0.5 + rand(0, 0.5);
      b.ink = Math.random() < 0.72;
    }
  };
  return {
    cursor: "pointer",
    wants: (p) => !!w.letterAt(p.x, p.y, 10),
    down(p) {
      ptr = p;
      held = true;
      const l = w.letterAt(p.x, p.y, 10);
      if (l) pop(l, p);
    },
    move(p) {
      ptr = p;
    },
    up(p) {
      held = false;
      if (p.touch) ptr = null;
    },
    leave: () => (ptr = null),
    frame(dt) {
      let busy = false;
      w.begin();
      const R = w.letters[0].h * 0.55;
      for (const l of w.letters) {
        const s = st[l.i];
        if (s.t < 0) {
          w.shadow(l);
          continue;
        }
        busy = true;
        s.t += dt;
        // Stirring keeps the pieces loose for a while longer.
        const stirring = ptr && (held || !ptr.touch) && s.t < 4 && Math.hypot(ptr.x - l.cx, ptr.y - l.cy) < l.h * 0.9;
        let far = 0;
        const drag = Math.exp(-3.2 * dt);
        for (const b of s.bits) {
          const home = clamp((s.t - b.wait) * 1.6) * (stirring ? 0.35 : 1);
          if (ptr && (held || !ptr.touch) && s.t < 5) {
            const dx = b.x - ptr.x;
            const dy = b.y - ptr.y;
            const d = Math.hypot(dx, dy);
            if (d < R && d > 0.1) {
              const f = (1 - d / R) * l.h * 40 * dt;
              b.vx += (dx / d) * f;
              b.vy += (dy / d) * f;
            }
          }
          const k = 60 * home;
          b.vx = (b.vx + (b.hx - b.x) * k * dt) * (home > 0 ? Math.exp(-(3.2 + 9 * home) * dt) : drag);
          b.vy = (b.vy + (b.hy - b.y) * k * dt) * (home > 0 ? Math.exp(-(3.2 + 9 * home) * dt) : drag);
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < 0 || b.x > w.w) b.vx *= -0.6;
          if (b.y < 0 || b.y > w.h) b.vy *= -0.6;
          b.x = clamp(b.x, 0, w.w);
          b.y = clamp(b.y, 0, w.h);
          const off = Math.abs(b.hx - b.x) + Math.abs(b.hy - b.y);
          if (off > far) far = off;
          w.dot(b.x, b.y, size, b.ink || home > 0.8, 1);
        }
        const back = smooth(1.2, 2.6, s.t);
        w.shadow(l, REST, 0.3 + 0.7 * back, 0, 0, 0.25 + 0.75 * back);
        if ((s.t > 1.5 && far < w.cell * 1.5) || s.t > 7) s.t = -1;
      }
      for (const l of w.letters) {
        const s = st[l.i];
        if (s.t < 0) w.face(l);
        else if (s.t > 6.5) w.face(l, 0, 0, 0, 1, false, (s.t - 6.5) * 2);
      }
      w.end();
      return busy;
    },
  };
}

// Drag: pull a letter away on a stretchy tether and let it snap back.
function tug(w: World): Effect {
  const st = w.letters.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0 }));
  let grab: { l: Letter; x: number; y: number; tx: number; ty: number; moved: boolean } | null = null;
  const limit = () => w.letters[0].h * (w.narrow ? 1.6 : 1.5);
  return {
    cursor: "grab",
    wants: (p) => !!w.letterAt(p.x, p.y, 10),
    down(p) {
      const l = w.letterAt(p.x, p.y, 10);
      if (l) grab = { l, x: p.x - st[l.i].x, y: p.y - st[l.i].y, tx: st[l.i].x, ty: st[l.i].y, moved: false };
    },
    move(p) {
      if (!grab) return;
      let x = p.x - grab.x;
      let y = p.y - grab.y;
      const d = Math.hypot(x, y);
      if (d > 6) grab.moved = true;
      // Rubber-band resistance grows with distance.
      const m = limit();
      const k = d > 0 ? (m * Math.tanh(d / m)) / d : 0;
      x *= k;
      y *= k;
      grab.tx = x;
      grab.ty = y;
    },
    up() {
      if (!grab) return;
      const s = st[grab.l.i];
      // A plain click gives the letter a hop.
      if (!grab.moved) {
        s.vy = -grab.l.h * 5;
        s.vr = rand(-3, 3);
      }
      grab = null;
    },
    frame(dt) {
      let busy = !!grab;
      w.begin();
      const steps = 3;
      const h = dt / steps;
      for (let n = 0; n < steps; n++)
        for (const l of w.letters) {
          const s = st[l.i];
          const held = grab?.l === l;
          const tx = held ? grab!.tx : 0;
          const ty = held ? grab!.ty : 0;
          const K = held ? 500 : 190;
          const C = held ? 38 : 11;
          s.vx += ((tx - s.x) * K - s.vx * C) * h;
          s.vy += ((ty - s.y) * K - s.vy * C) * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
          const tr = clamp((s.x / l.h) * 0.25 + (s.vx / l.h) * 0.03, -0.35, 0.35);
          s.vr += ((tr - s.r) * 160 - s.vr * 12) * h;
          s.r += s.vr * h;
        }
      // Neighbours get tugged along a little.
      if (grab) {
        const g = st[grab.l.i];
        for (const l of w.letters) {
          if (l === grab.l) continue;
          const s = st[l.i];
          const near = Math.exp(-Math.hypot(l.cx - grab.l.cx, l.cy - grab.l.cy) / (l.w * 1.2));
          s.vx += g.x * near * 40 * dt;
          s.vy += g.y * near * 40 * dt;
        }
      }
      for (const l of w.letters) {
        const s = st[l.i];
        const d = Math.hypot(s.x, s.y);
        const moving = grab?.l === l || d > 0.4 || Math.hypot(s.vx, s.vy) > 4 || Math.abs(s.r) > 0.002;
        if (!moving) {
          Object.assign(s, { x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0 });
          w.shadow(l);
          continue;
        }
        busy = true;
        const away = clamp(d / (l.h * 0.5));
        w.shadow(l, REST, 1 - away * 0.6, 0, 0, 1 - away * 0.7);
        if (d > w.cell) {
          w.ghost(l, 0.3 * away);
          // The tether is the letter's own silhouette smeared back home.
          const n = Math.ceil(d / w.cell);
          const stride = Math.max(1, Math.ceil(n / 90));
          for (let j = 0; j <= n; j += stride) {
            const u = j / n;
            const ox = Math.round((s.x * u) / w.cell);
            const oy = Math.round((s.y * u) / w.cell);
            const v = 0.2 + 0.8 * u;
            for (let e = 0; e < l.edge.length; e += 2) {
              const c = l.edge[e] + ox;
              const r = l.edge[e + 1] + oy;
              if (c < 0 || r < 0 || c >= w.cols || r >= w.rows) continue;
              const k = r * w.cols + c;
              if (v > w.field[k]) w.field[k] = v;
            }
          }
        }
      }
      for (const l of w.letters) if (grab?.l !== l) w.face(l, st[l.i].x, st[l.i].y, st[l.i].r);
      if (grab) {
        const s = st[grab.l.i];
        w.face(grab.l, s.x, s.y, s.r, 1, true);
      }
      w.end();
      return busy;
    },
  };
}

// Press and hold: charge up and send rings of dots out through the page.
function pulse(w: World): Effect {
  type Ring = { x: number; y: number; r: number; life: number; power: number };
  const rings: Ring[] = [];
  const st = w.letters.map(() => ({ s: 0, v: 0 }));
  let held: { l: Letter; x: number; y: number; t: number; next: number } | null = null;
  let charge = 0;
  const H = w.letters[0].h;
  const emit = (x: number, y: number, power: number) => {
    if (rings.length > 5) rings.shift();
    rings.push({ x, y, r: 0, life: 1, power });
  };
  const maxR = Math.hypot(w.w, w.h) * 0.75;
  return {
    cursor: "pointer",
    wants: (p) => !!w.letterAt(p.x, p.y, 10),
    down(p) {
      const l = w.letterAt(p.x, p.y, 10);
      if (!l) return;
      held = { l, x: p.x, y: p.y, t: 0, next: 0.35 };
      emit(p.x, p.y, 0.7);
      st[l.i].v -= 1.6;
    },
    move(p) {
      if (held) {
        held.x = p.x;
        held.y = p.y;
      }
    },
    up() {
      if (!held) return;
      if (charge > 0.25) {
        emit(held.x, held.y, 0.8 + charge * 0.8);
        for (const l of w.letters) st[l.i].v += (l === held.l ? 3 : 1.4) * charge;
      } else st[held.l.i].v += 1.2;
      held = null;
    },
    frame(dt) {
      if (held) {
        held.t += dt;
        charge = clamp((held.t - 0.15) / 1.4);
        held.next -= dt;
        if (held.next <= 0) {
          emit(held.x, held.y, 0.6 + charge * 0.6);
          held.next = 0.42 - charge * 0.2;
        }
      } else charge = Math.max(0, charge - dt * 3);
      let busy = !!held || rings.length > 0 || charge > 0;
      w.begin();
      for (const l of w.letters) {
        const s = st[l.i];
        const target = held?.l === l ? -0.06 - charge * 0.06 : 0;
        s.v += ((target - s.s) * 320 - s.v * 13) * dt;
        s.s += s.v * dt;
        if (Math.abs(s.s) > 0.001 || Math.abs(s.v) > 0.01) busy = true;
        else s.s = s.v = 0;
        w.shadow(l, REST, 1 + charge * 0.5 + s.s * 4, 0, 0, 1);
      }
      const { cols, rows, cell, field } = w;
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i];
        const prev = g.r;
        g.r += (H * 3.2 + 200) * dt * (0.8 + g.power * 0.4);
        g.life = 1 - g.r / (maxR * (0.55 + g.power * 0.4));
        if (g.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        for (const l of w.letters) {
          const d = Math.hypot(l.cx - g.x, l.cy - g.y);
          if (prev < d && g.r >= d) st[l.i].v += 1.3 * g.life * g.power;
        }
        const band = H * (0.28 + 0.2 * g.power);
        const r1 = g.r / cell;
        const r0 = Math.max(0, (g.r - band) / cell);
        const cx = g.x / cell;
        const cy = g.y / cell;
        const amp = Math.min(1, g.life * 1.6) * Math.min(1, 0.55 + g.power * 0.4);
        const y0 = Math.max(0, Math.floor(cy - r1));
        const y1 = Math.min(rows - 1, Math.ceil(cy + r1));
        const x0 = Math.max(0, Math.floor(cx - r1));
        const x1 = Math.min(cols - 1, Math.ceil(cx + r1));
        const inv = 1 / (r1 - r0 || 1);
        const q0 = r0 * r0;
        const q1 = r1 * r1;
        for (let y = y0; y <= y1; y++) {
          const dy = y - cy;
          const dy2 = dy * dy;
          if (dy2 > q1) continue;
          const outer = Math.sqrt(q1 - dy2);
          const inner = dy2 < q0 ? Math.sqrt(q0 - dy2) : 0;
          const xe = Math.min(x1, Math.ceil(cx + outer));
          for (let x = Math.max(x0, Math.floor(cx - outer)); x <= xe; x++) {
            const dx = x - cx;
            if (inner > 2 && dx > -inner + 1 && dx < inner - 1) {
              x = Math.floor(cx + inner) - 1;
              continue;
            }
            const q = dx * dx + dy2;
            if (q > q1 || q < q0) continue;
            const u = (Math.sqrt(q) - r0) * inv;
            const v = u * u * amp;
            const k = y * cols + x;
            if (v > field[k]) field[k] = v;
          }
        }
      }
      if (held && charge > 0) {
        // A glow gathers under the pointer while charging.
        const R = (H * (0.3 + charge * 0.5)) / cell;
        const cx = held.x / cell;
        const cy = held.y / cell;
        for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(rows, cy + R); y++)
          for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(cols, cx + R); x++) {
            const v = (1 - Math.hypot(x - cx, y - cy) / R) * 1.4 * charge;
            const k = y * cols + x;
            if (v > field[k]) field[k] = v;
          }
      }
      for (const l of w.letters) {
        const shake = held?.l === l ? charge * H * 0.012 : 0;
        w.face(l, rand(-1, 1) * shake, rand(-1, 1) * shake, 0, 1 + st[l.i].s);
      }
      w.end();
      return busy;
    },
  };
}

// Double-click: the letters drop and tumble, and the pointer can bat them around.
function tumble(w: World): Effect {
  const st = w.letters.map((l) => ({ l, x: l.cx, y: l.cy, vx: 0, vy: 0, r: 0, vr: 0, fx: 0, fy: 0, fr: 0, delay: 0 }));
  const H = w.letters[0].h;
  // Letters shrink a little in flight so there is room to knock them around.
  const small = w.narrow ? 0.8 : 0.72;
  let phase: "rest" | "fall" | "home" = "rest";
  let t = 0;
  let idle = 0;
  let last = { t: -1e9, x: 0, y: 0 };
  let ptr: Pt | null = null;
  let pv = { x: 0, y: 0 };
  let down = false;
  const drop = (p: Pt) => {
    phase = "fall";
    t = idle = 0;
    for (const s of st) {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      s.delay = (d / (H * 6)) * 0.8;
      s.vx = ((s.x - p.x) / (d + H)) * H * 3 + rand(-1, 1) * H;
      s.vy = -H * (w.narrow ? rand(5, 8) : rand(1.5, 3));
      s.vr = rand(-5, 5);
    }
  };
  return {
    cursor: "pointer",
    wants: (p) => phase !== "rest" || !!w.letterAt(p.x, p.y, 14),
    down(p) {
      const now = performance.now();
      ptr = p;
      down = true;
      pv = { x: 0, y: 0 };
      if (phase === "fall") {
        idle = 0;
        for (const s of st) {
          const dx = s.x - p.x;
          const dy = s.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < H * 1.6) {
            const f = (1 - d / (H * 1.6)) * H * 9;
            s.vx += (dx / (d + 1)) * f;
            s.vy -= f * 1.1;
            s.vr += rand(-8, 8);
          }
        }
        return;
      }
      if (now - last.t < 450 && Math.hypot(p.x - last.x, p.y - last.y) < 60) {
        last.t = -1e9;
        drop(p);
      } else last = { t: now, x: p.x, y: p.y };
    },
    move(p) {
      if (ptr) {
        pv.x = pv.x * 0.5 + (p.x - ptr.x) * 30;
        pv.y = pv.y * 0.5 + (p.y - ptr.y) * 30;
      }
      ptr = p;
    },
    up(p) {
      down = false;
      if (p.touch) ptr = null;
    },
    leave: () => (ptr = null),
    frame(dt) {
      if (phase === "rest") return false;
      t += dt;
      w.begin();
      if (phase === "fall") {
        idle += dt;
        const speed = Math.hypot(pv.x, pv.y);
        for (const s of st) {
          if (t < s.delay) continue;
          const R = Math.min(s.l.w, s.l.h) * 0.5 * small;
          s.vy += H * 16 * dt;
          if (ptr && (!ptr.touch || down)) {
            const dx = s.x - ptr.x;
            const dy = s.y - ptr.y;
            const d = Math.hypot(dx, dy) + 0.01;
            const reach = R + H * 0.15;
            if (d < reach && speed > H) {
              const push = Math.min(speed, H * 14);
              s.vx += ((dx / d) * push * 0.8 + pv.x * 0.5 - s.vx) * 0.35;
              s.vy += ((dy / d) * push * 0.8 + pv.y * 0.5 - H * 3 - s.vy) * 0.35;
              s.vr += ((dx * pv.y - dy * pv.x) / (d * R)) * 0.2;
              idle = 0;
            }
          }
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.r += s.vr * dt;
          s.vr = clamp(s.vr, -14, 14);
          if (s.y > w.h - R) {
            s.y = w.h - R;
            s.vy = Math.abs(s.vy) > H ? -s.vy * 0.5 : 0;
            s.vx *= Math.exp(-2.5 * dt);
            s.vr += (s.vx / R - s.vr) * 0.2;
          }
          if (s.y < R) {
            s.y = R;
            s.vy = Math.abs(s.vy) * 0.5;
          }
          if (s.x < R || s.x > w.w - R) {
            s.x = clamp(s.x, R, w.w - R);
            s.vx = (s.x === R ? 1 : -1) * Math.abs(s.vx) * 0.6;
          }
        }
        for (let i = 0; i < st.length; i++)
          for (let j = i + 1; j < st.length; j++) {
            const a = st[i];
            const b = st[j];
            if (t < a.delay || t < b.delay) continue;
            const R = ((a.l.w + a.l.h + b.l.w + b.l.h) / 4) * 0.95 * small;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) + 0.01;
            if (d >= R) continue;
            const nx = dx / d;
            const ny = dy / d;
            const o = (R - d) / 2;
            a.x -= nx * o;
            a.y -= ny * o;
            b.x += nx * o;
            b.y += ny * o;
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) {
              const imp = -rel * 0.75;
              a.vx -= nx * imp;
              a.vy -= ny * imp;
              b.vx += nx * imp;
              b.vy += ny * imp;
            }
          }
        pv.x *= Math.exp(-12 * dt);
        pv.y *= Math.exp(-12 * dt);
        if (idle > 3 || t > 14) {
          phase = "home";
          t = 0;
          for (const s of st) {
            s.fx = s.x;
            s.fy = s.y;
            s.fr = turn(0, s.r);
          }
        }
      }
      let done = phase === "home";
      for (const s of st) {
        let lift: number;
        if (phase === "home") {
          const u = clamp((t - s.l.i * 0.08) / 0.9);
          if (u < 1) done = false;
          const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
          s.x = s.fx + (s.l.cx - s.fx) * e;
          s.y = s.fy + (s.l.cy - s.fy) * e;
          s.r = s.fr * (1 - e);
          lift = 1 - e;
        } else lift = smooth(0, 0.35, t - s.delay);
        w.ghost(s.l, 0.22 * lift);
        w.shadow(s.l, REST, 1, 0, 0, 1 - lift);
        const k = 1 + (small - 1) * lift;
        if (lift > 0) {
          const o = H * 0.07 * lift;
          w.cast(s.l, 0.3 * lift, s.x + o * 2.2, s.y + o * 2.2, s.r, k);
          w.cast(s.l, 0.7 * lift, s.x + o, s.y + o, s.r, k);
        }
        w.face(s.l, s.x - s.l.cx, s.y - s.l.cy, s.r, k);
      }
      w.end();
      if (done) {
        phase = "rest";
        for (const s of st) Object.assign(s, { x: s.l.cx, y: s.l.cy, vx: 0, vy: 0, r: 0, vr: 0 });
      }
      return !done;
    },
  };
}

export const effects = { sundial, burst, tug, pulse, tumble };
export type EffectName = keyof typeof effects;
