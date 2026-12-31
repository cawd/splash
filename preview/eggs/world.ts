import { rgb } from "@/dither/color";
import { bayer, type Box, type Grid } from "@/dither/engine";
import { castLayout } from "@/dither/scenes";

export type Letter = {
  i: number;
  // Ink bounds in CSS pixels.
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  sx: number;
  sy: number;
  // The face at device resolution, moved with transforms.
  face: HTMLCanvasElement;
  // Last transform applied, and whether this frame drew the face.
  shown: string;
  drawn: boolean;
  // Resting shadow cells and densities, cached.
  rk: Int32Array;
  rv: Float32Array;
  // Coverage on the dither grid, in grid cells relative to (gx, gy).
  gx: number;
  gy: number;
  gw: number;
  gh: number;
  mask: Uint8Array;
  // Cells on the outline, as x, y pairs in grid space.
  edge: Int16Array;
  // Shadow length multiplier.
  reach: number;
};

const pack = (c: string) => {
  const [r, g, b] = rgb(c);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

export const REST = Math.PI / 4;

export class World {
  cols: number;
  rows: number;
  cell: number;
  w: number;
  h: number;
  narrow: boolean;
  len: number;
  box: Box;
  letters: Letter[];
  // Shadow density per cell, and the threshold that turns it into dots.
  field: Float32Array;
  // Cells drawn in the ink color on the dot layer.
  sparks: Uint8Array;
  thresh: Float32Array;
  // Distance along the resting shadow, 0 at the letters and 1 at its end.
  depth: Float32Array;
  owner: Int8Array;
  accent: string;
  ink: string;
  bg: string;
  private px: Uint32Array;
  private img: ImageData;
  private dctx: CanvasRenderingContext2D;
  private cAccent: number;
  private cInk: number;
  private hit: Int8Array;

  constructor(
    g: Grid,
    dpr: number,
    dots: HTMLCanvasElement,
    faces: HTMLElement,
  ) {
    const { cols, rows, cell } = g;
    this.cols = cols;
    this.rows = rows;
    this.cell = cell;
    this.w = g.w;
    this.h = g.h;
    this.narrow = g.narrow;
    this.accent = g.pal.accent;
    this.ink = g.pal.ink;
    this.bg = g.pal.bg;
    this.cAccent = pack(this.accent);
    this.cInk = pack(this.ink);

    const { glyphs, box, len, gap } = castLayout(g);
    this.box = box;
    this.len = len;
    this.field = new Float32Array(cols * rows);
    this.sparks = new Uint8Array(cols * rows);
    this.thresh = new Float32Array(cols * rows);
    this.depth = new Float32Array(cols * rows).fill(9);
    this.owner = new Int8Array(cols * rows).fill(-1);
    this.hit = new Int8Array(cols * rows).fill(-1);

    dots.width = cols;
    dots.height = rows;
    dots.style.width = `${cols * cell}px`;
    dots.style.height = `${rows * cell}px`;
    this.dctx = dots.getContext("2d")!;
    this.img = this.dctx.createImageData(cols, rows);
    this.px = new Uint32Array(this.img.data.buffer);
    faces.replaceChildren();

    const probe = canvas(cols, rows).getContext("2d", { willReadFrequently: true })!;
    const pad = Math.ceil(gap + 2);
    this.letters = glyphs.map((gl, i) => {
      probe.setTransform(1, 0, 0, 1, 0, 0);
      probe.clearRect(0, 0, cols, rows);
      probe.setTransform(1 / cell, 0, 0, 1 / cell, 0, 0);
      gl.font(probe);
      const m = probe.measureText(gl.ch);
      const x = gl.x - m.actualBoundingBoxLeft;
      const y = gl.y - m.actualBoundingBoxAscent;
      const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      probe.fillStyle = "#fff";
      probe.fillText(gl.ch, gl.x, gl.y);
      const gx = Math.max(0, Math.floor(x / cell) - 1);
      const gy = Math.max(0, Math.floor(y / cell) - 1);
      const gw = Math.min(cols - gx, Math.ceil(w / cell) + 3);
      const gh = Math.min(rows - gy, Math.ceil(h / cell) + 3);
      const data = probe.getImageData(gx, gy, gw, gh).data;
      const mask = new Uint8Array(gw * gh);
      for (let k = 0; k < mask.length; k++) mask[k] = data[k * 4 + 3] > 127 ? 1 : 0;
      const edge: number[] = [];
      for (let r = 0; r < gh; r++)
        for (let c = 0; c < gw; c++) {
          const k = r * gw + c;
          if (!mask[k]) continue;
          this.hit[(gy + r) * cols + gx + c] = i;
          if (!mask[k - 1] || !mask[k + 1] || !mask[k - gw] || !mask[k + gw]) edge.push(gx + c, gy + r);
        }
      // Snap the sprite to device pixels so it lands exactly on the resting frame.
      const sx = Math.floor((x - pad) * dpr) / dpr;
      const sy = Math.floor((y - pad) * dpr) / dpr;
      const face = canvas((w + pad * 2 + 1) * dpr, (h + pad * 2 + 1) * dpr);
      const f = face.getContext("2d")!;
      f.setTransform(dpr, 0, 0, dpr, -sx * dpr, -sy * dpr);
      gl.font(f);
      f.lineJoin = "round";
      f.lineWidth = gap * 2;
      f.strokeStyle = this.bg;
      f.strokeText(gl.ch, gl.x, gl.y);
      f.fillStyle = this.ink;
      f.fillText(gl.ch, gl.x, gl.y);
      // Each face is its own layer, so moving it is a compositor transform.
      Object.assign(face.style, {
        left: "0",
        top: "0",
        width: `${face.width / dpr}px`,
        height: `${face.height / dpr}px`,
        transformOrigin: `${x + w / 2 - sx}px ${y + h / 2 - sy}px`,
      });
      faces.append(face);
      return {
        i, x, y, w, h, cx: x + w / 2, cy: y + h / 2, sx, sy,
        face, shown: "", drawn: false, rk: new Int32Array(0), rv: new Float32Array(0),
        gx, gy, gw, gh, mask, edge: Int16Array.from(edge),
        reach: g.narrow && gl.line === 0 ? 0.55 : 1,
      };
    });

    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const k = r * cols + c;
        this.thresh[k] = bayer(c, r);
        if (this.hit[k] >= 0) {
          this.owner[k] = this.hit[k];
          this.depth[k] = 0;
        } else if (c > 0 && r > 0 && this.owner[k - cols - 1] >= 0) {
          const o = this.owner[k - cols - 1];
          const d = this.depth[k - cols - 1] + 1 / (len * this.letters[o].reach);
          if (d < 1) {
            this.owner[k] = o;
            this.depth[k] = d;
          }
        }
      }
    for (const l of this.letters) {
      this.cast0(l, REST, 1, 0, 0, 1);
      const ks: number[] = [];
      for (let k = 0; k < this.field.length; k++) if (this.field[k] > 0) ks.push(k);
      l.rk = Int32Array.from(ks);
      l.rv = Float32Array.from(ks, (k) => this.field[k]);
      this.field.fill(0);
    }
  }

  // The letter under a point, allowing for counters and a little slack.
  letterAt(x: number, y: number, slack = 0): Letter | null {
    const k = Math.floor(y / this.cell) * this.cols + Math.floor(x / this.cell);
    if (x >= 0 && y >= 0 && x < this.w && this.hit[k] >= 0) return this.letters[this.hit[k]];
    let best: Letter | null = null;
    let bd = Infinity;
    for (const l of this.letters) {
      const dx = Math.max(l.x - x, 0, x - l.x - l.w);
      const dy = Math.max(l.y - y, 0, y - l.y - l.h);
      const d = Math.hypot(dx, dy);
      if (d <= slack && d < bd) {
        bd = d;
        best = l;
      }
    }
    return best;
  }

  overMark(x: number, y: number, slack = 0) {
    const b = this.box;
    return x > b.x - slack && x < b.x + b.w + slack && y > b.y - slack && y < b.y + b.h + slack;
  }

  begin() {
    this.field.fill(0);
    this.sparks.fill(0);
    for (const l of this.letters) l.drawn = false;
  }

  end() {
    const { field, thresh, sparks, px, cAccent, cInk } = this;
    for (let k = 0; k < px.length; k++) px[k] = sparks[k] ? cInk : thresh[k] < field[k] ? cAccent : 0;
    this.dctx.putImageData(this.img, 0, 0);
    for (const l of this.letters) if (!l.drawn) this.apply(l, "hidden");
  }

  // Casts a letter's shadow in any direction. `scale` stretches its length.
  shadow(l: Letter, angle = REST, scale = 1, ox = 0, oy = 0, gain = 1) {
    if (angle !== REST || scale !== 1 || ox || oy) return this.cast0(l, angle, scale, ox, oy, gain);
    if (gain <= 0) return;
    const { rk, rv } = l;
    const f = this.field;
    for (let j = 0; j < rk.length; j++) {
      const v = rv[j] * gain;
      if (v > f[rk[j]]) f[rk[j]] = v;
    }
  }

  private cast0(l: Letter, angle: number, scale: number, ox: number, oy: number, gain: number) {
    const { cols, rows, field } = this;
    const dx = Math.round(ox / this.cell);
    const dy = Math.round(oy / this.cell);
    const e = l.edge;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    // Step one cell along the major axis so the rays leave no gaps.
    // The resting diagonal covers one cell on each axis per step.
    const major = Math.max(Math.abs(ca), Math.abs(sa));
    const n = Math.round(this.len * l.reach * scale * Math.SQRT2 * major);
    if (n < 1 || gain <= 0) return;
    const ux = ca / major;
    const uy = sa / major;
    for (let j = 0; j < e.length; j += 2) {
      const ex = e[j] + dx + 0.5;
      const ey = e[j + 1] + dy + 0.5;
      const inv = gain / n;
      for (let s = 1; s < n; s++) {
        const fx = ex + ux * s;
        const fy = ey + uy * s;
        if (fx < 0 || fy < 0) break;
        const c = fx | 0;
        const r = fy | 0;
        if (c >= cols || r >= rows) break;
        const v = (n - s) * inv;
        const k = r * cols + c;
        if (v > field[k]) field[k] = v;
      }
    }
  }

  // Fills a letter's own silhouette with shadow, used when its face is away.
  ghost(l: Letter, v: number, ox = 0, oy = 0) {
    const dx = l.gx + Math.round(ox / this.cell);
    const dy = l.gy + Math.round(oy / this.cell);
    for (let r = 0; r < l.gh; r++) {
      const y = dy + r;
      if (y < 0 || y >= this.rows) continue;
      for (let c = 0; c < l.gw; c++) {
        const x = dx + c;
        if (l.mask[r * l.gw + c] && x >= 0 && x < this.cols) {
          const k = y * this.cols + x;
          if (v > this.field[k]) this.field[k] = v;
        }
      }
    }
  }

  // A turned and scaled silhouette, for letters in flight.
  cast(l: Letter, v: number, cx: number, cy: number, rot: number, scale: number) {
    const { cell, cols, rows, field } = this;
    const co = Math.cos(rot) / scale;
    const si = Math.sin(rot) / scale;
    const R = (Math.hypot(l.w, l.h) / 2) * scale;
    const x0 = Math.max(0, Math.floor((cx - R) / cell));
    const x1 = Math.min(cols - 1, Math.ceil((cx + R) / cell));
    const y0 = Math.max(0, Math.floor((cy - R) / cell));
    const y1 = Math.min(rows - 1, Math.ceil((cy + R) / cell));
    const mx = l.cx / cell - l.gx;
    const my = l.cy / cell - l.gy;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy / cell;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx / cell;
        const u = Math.floor(dx * co + dy * si + mx);
        const q = Math.floor(dy * co - dx * si + my);
        if (u < 0 || q < 0 || u >= l.gw || q >= l.gh || !l.mask[q * l.gw + u]) continue;
        const k = y * cols + x;
        if (v > field[k]) field[k] = v;
      }
    }
  }

  dot(x: number, y: number, size = 1, ink = false, v = 1) {
    const c0 = Math.floor(x / this.cell);
    const r0 = Math.floor(y / this.cell);
    for (let r = r0; r < r0 + size; r++) {
      if (r < 0 || r >= this.rows) continue;
      for (let c = c0; c < c0 + size; c++) {
        if (c < 0 || c >= this.cols) continue;
        const k = r * this.cols + c;
        if (ink) this.sparks[k] = 1;
        else if (v > this.field[k]) this.field[k] = v;
      }
    }
  }

  private apply(l: Letter, key: string, transform = "", alpha = 1, top = false) {
    if (l.shown === key) return;
    l.shown = key;
    const st = l.face.style;
    if (key === "hidden") {
      st.opacity = "0";
      return;
    }
    st.opacity = alpha < 1 ? alpha.toFixed(2) : "";
    st.transform = transform;
    st.zIndex = top ? "1" : "";
  }

  // Places a letter face, offset and optionally turned or scaled about its center.
  face(l: Letter, ox = 0, oy = 0, rot = 0, scale = 1, top = false, alpha = 1) {
    if (alpha <= 0) return;
    l.drawn = true;
    let tf = `translate(${(l.sx + ox).toFixed(3)}px,${(l.sy + oy).toFixed(3)}px)`;
    if (rot || scale !== 1) tf += ` rotate(${rot.toFixed(4)}rad) scale(${scale.toFixed(4)})`;
    this.apply(l, `${tf}|${alpha.toFixed(2)}|${top}`, tf, alpha, top);
  }

  faces() {
    for (const l of this.letters) this.face(l);
  }

  // A calm stand-in for reduced motion: the touched letter's shadow lightens in place.
  calm(l: Letter | null) {
    this.begin();
    for (let k = 0; k < this.field.length; k++) {
      const d = this.depth[k];
      if (d <= 0 || d >= 1) continue;
      if (!l || this.owner[k] === l.i) {
        if (this.thresh[k] < (1 - d) * 0.5) this.sparks[k] = 1;
        else this.field[k] = 1 - d;
      } else this.field[k] = 1 - d;
    }
    this.faces();
    this.end();
  }
}
