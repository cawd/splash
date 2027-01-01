export type RGB = [number, number, number];

// The fixed cobalt palette.
export const pal = {
  bg: "#3550e8",
  ink: "#f6f8ff",
  mute: "#d7e2ff",
  accent: "#9e8dfc",
};
export type Palette = typeof pal;

export function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
