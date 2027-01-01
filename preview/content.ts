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
    slug: "digits",
    name: "Digits",
    summary: "A patch of white digits on black follows the pointer through the letters.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "ascii",
    name: "ASCII",
    summary: "The shadow around the pointer turns into ASCII characters.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "binary",
    name: "Binary",
    summary: "Binary digits grow toward the pointer and flip as it passes.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "code",
    name: "Code",
    summary: "Lines of code decode behind the letters wherever the pointer goes.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "halftone",
    name: "Halftone",
    summary: "The shadow swells into halftone dots around the pointer.",
    background: "#3550e8",
    dock: "top-right",
  },
];

export const eggs: Variation[] = [
  {
    slug: "sundial",
    name: "Sundial",
    summary: "Move across the letters and their shadows follow your light.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "burst",
    name: "Burst",
    summary: "Click or tap a letter, then stir up the pieces.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "tug",
    name: "Tug",
    summary: "Grab a letter, pull it away, and let go.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "pulse",
    name: "Pulse",
    summary: "Press and hold a letter, and keep holding as you move.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "tumble",
    name: "Tumble",
    summary: "Double-click or double-tap the letters, then knock them around.",
    background: "#3550e8",
    dock: "top-right",
  },
];

export const dithered: Variation[] = [
  {
    slug: "cutout",
    name: "Cutout",
    summary: "The wordmark reverses as it crosses a hard diagonal edge.",
    background: "#f3b6cf",
    dock: "top",
  },
  {
    slug: "orb",
    name: "Orb",
    summary: "A sphere shaded in dots sits behind the wordmark.",
    background: "#f4c430",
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
    slug: "cast",
    name: "Cast",
    summary: "Solid letters throw a long dithered shadow.",
    background: "#3550e8",
    dock: "top-right",
  },
  {
    slug: "echo",
    name: "Echo",
    summary: "Two dithered copies of the wordmark recede behind the solid one.",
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
  {
    base: "",
    title: "CAWD hover effects",
    intro: "Five hover effects that follow the pointer across the Cast wordmark. Open one and move over the letters, or slide a finger over them on a phone.",
    variations,
  },
  { base: "/round-3", title: "CAWD easter eggs, round 3", intro: "Five copies of Cast, each hiding something in the wordmark.", variations: eggs },
  { base: "/round-2", title: "CAWD landing variations, round 2", intro: "The five dithered takes on Signal.", variations: dithered },
  { base: "/round-1", title: "CAWD landing variations, round 1", intro: "The five original directions for cawd.dev.", variations: originals },
];

export const colorOf = (slug: string) => dithered.find((v) => v.slug === slug)!.background;
