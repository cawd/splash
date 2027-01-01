export type RGB = [number, number, number];
type LCH = [number, number, number];

export type Palette = {
  bg: string;
  ink: string;
  mute: string;
  accent: string;
  onAccent: string;
  dark: boolean;
};

export function normalize(value: string | null | undefined): string | null {
  if (!value) return null;
  let v = value.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) v = [...v].map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/.test(v) ? `#${v}` : null;
}

export function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hex([r, g, b]: RGB): string {
  return "#" + [r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");
}

const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function luminance(color: string): number {
  const [r, g, b] = rgb(color).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function toLch(color: string): LCH {
  const [r, g, b] = rgb(color).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}

function fromLch([L, C, H]: LCH): string {
  const h = (H * Math.PI) / 180;
  for (let c = C; ; c *= 0.92) {
    const A = c * Math.cos(h);
    const B = c * Math.sin(h);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const out = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (c < 0.002 || out.every((v) => v >= -0.001 && v <= 1.001)) {
      return hex(out.map((v) => gam(Math.min(1, Math.max(0, v)))) as RGB);
    }
  }
}

// Moves lightness away from `against` until the contrast target is met.
function reach(against: string, [L, C, H]: LCH, target: number, dir: 1 | -1): string {
  let l = L;
  let out = fromLch([l, C, H]);
  while (contrast(out, against) < target && l > 0 && l < 1) {
    l = Math.min(1, Math.max(0, l + dir * 0.01));
    out = fromLch([l, C, H]);
  }
  if (contrast(out, against) < target) return dir > 0 ? "#ffffff" : "#000000";
  return out;
}

function inkFor(bg: string): { ink: string; dir: 1 | -1 } {
  const [, C, H] = toLch(bg);
  const dir = contrast(bg, "#000000") >= contrast(bg, "#ffffff") ? -1 : 1;
  const c = Math.min(C, 0.2) * 0.22;
  const start: LCH = dir < 0 ? [0.17, c, H] : [0.97, c * 0.6, H];
  return { ink: reach(bg, start, 5.6, dir), dir };
}

export function palette(bg: string): Palette {
  const [L, C, H] = toLch(bg);
  const { ink, dir } = inkFor(bg);
  const grey = C < (L > 0.88 ? 0.012 : 0.03);
  // Neutrals borrow Signal's vermilion so the accent still reads as a color.
  const hue = grey ? 32 : H;
  const chroma = grey ? 0.14 : Math.max(C, 0.12);

  const [iL] = toLch(ink);
  const room = contrast(ink, bg);
  const mute = reach(bg, [L + (iL - L) * 0.62, Math.min(C, 0.2) * 0.4, H], Math.min(4.6, room), dir);

  // The accent leans the same way as the ink, with a small hue turn.
  // Darkened yellows turn muddy, so warm hues swing toward orange and red.
  const warm = hue > 55 && hue < 125;
  const turn = grey ? 0 : dir < 0 ? (warm ? -45 : -16) : warm ? 0 : 20;
  const light = Math.min(1, Math.max(0, (L - 0.85) / 0.1));
  const accentL = dir < 0 ? Math.min(0.6, Math.max(0.38, L - 0.26)) + light * 0.04 : Math.max(0.66, Math.min(0.8, L + 0.26));
  // Very light fields get a softer accent so it supports the lettering.
  const accentC = Math.min(0.24, chroma * 1.2) * (1 - light * 0.35);
  const floor = Math.min(2.1, room / 2.5);
  let accent = reach(bg, [accentL, accentC, hue + turn], floor, dir);
  // Pull the accent back toward the field until solid ink stays distinct on top of it.
  for (let l = toLch(accent)[0]; contrast(ink, accent) < 2.5 && contrast(accent, bg) > floor; l -= dir * 0.01)
    accent = fromLch([l, accentC, hue + turn]);
  const onAccent = inkFor(accent).ink;

  return { bg, ink, mute, accent, onAccent, dark: dir > 0 };
}
