export const projects = [
  { name: "CodeWrap", repo: "codewrap-cli", href: "https://github.com/cawd/codewrap-cli" },
  { name: "MLX Chat", repo: "chat-with-mlx", href: "https://github.com/cawd/chat-with-mlx" },
  { name: "Just Push", repo: "justpush", href: "https://github.com/cawd/justpush" },
];

export const soon = "Coming soon";

export type Dock = "top" | "top-right";

export type Variation = {
  slug: string;
  name: string;
  summary: string;
  background: string;
  dock: Dock;
};

export const variations: Variation[] = [
  {
    slug: "dissolve",
    name: "Dissolve",
    summary: "The Signal wordmark breaks apart into dots.",
    background: "#ee5c43",
    dock: "top",
  },
  {
    slug: "cast",
    name: "Cast",
    summary: "Solid letters throw a long dithered shadow.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "orb",
    name: "Orb",
    summary: "A sphere shaded in dots sits behind the wordmark.",
    background: "#f4c430",
    dock: "top",
  },
  {
    slug: "cutout",
    name: "Cutout",
    summary: "The wordmark reverses as it crosses a hard diagonal edge.",
    background: "#f3b6cf",
    dock: "top",
  },
  {
    slug: "ripple",
    name: "Ripple",
    summary: "Dithered rings radiate from one corner behind the wordmark.",
    background: "#2e9e6b",
    dock: "top",
  },
  {
    slug: "mirror",
    name: "Mirror",
    summary: "The wordmark stands on a waterline above a dithered reflection.",
    background: "#7cc4e8",
    dock: "top",
  },
  {
    slug: "echo",
    name: "Echo",
    summary: "Three dithered copies of the wordmark recede behind the solid one.",
    background: "#1c1b22",
    dock: "top",
  },
];

export const originals: Variation[] = [
  {
    slug: "branch",
    name: "Branch",
    summary: "One line leaves the headline and forks into the projects.",
    background: "#10382a",
    dock: "top-right",
  },
  {
    slug: "thread",
    name: "Thread",
    summary: "A single winding line that carries the projects.",
    background: "#e9e5f6",
    dock: "top-right",
  },
  {
    slug: "tabs",
    name: "Tabs",
    summary: "Layered folder tabs in a soft serif.",
    background: "#f1ece2",
    dock: "top-right",
  },
  {
    slug: "horizon",
    name: "Horizon",
    summary: "A broad vermilion arc rising over a ruled row of projects.",
    background: "#f7f6f2",
    dock: "top-right",
  },
  {
    slug: "signal",
    name: "Signal",
    summary: "A full vermilion field and an oversized wordmark.",
    background: "#ee5c43",
    dock: "top",
  },
];

export const sets = [
  { base: "", variations },
  { base: "/round-1", variations: originals },
];

export const colorOf = (slug: string) => variations.find((v) => v.slug === slug)!.background;
