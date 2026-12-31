export const projects = [
  { name: "CodeWrap", repo: "codewrap-cli", href: "https://github.com/cawd/codewrap-cli" },
  { name: "MLX Chat", repo: "chat-with-mlx", href: "https://github.com/cawd/chat-with-mlx" },
  { name: "Just Push", repo: "justpush", href: "https://github.com/cawd/justpush" },
];

export const soon = "Coming soon";

export type Dock = "bottom" | "bottom-left" | "top-right" | "below-top" | "under-title";

export const variations: {
  slug: string;
  name: string;
  summary: string;
  background: string;
  dock: Dock;
  mobileDock: Dock;
}[] = [
  {
    slug: "branch",
    name: "Branch",
    summary: "One line leaves the headline and forks into the projects.",
    background: "#10382a",
    dock: "top-right",
    mobileDock: "below-top",
  },
  {
    slug: "balance",
    name: "Balance",
    summary: "The projects hang from CAWD like a balanced mobile.",
    background: "#fbf3e4",
    dock: "bottom-left",
    mobileDock: "bottom",
  },
  {
    slug: "layers",
    name: "Layers",
    summary: "The projects stack as layers of one body of work.",
    background: "#eaf5f3",
    dock: "top-right",
    mobileDock: "bottom",
  },
  {
    slug: "braces",
    name: "Braces",
    summary: "CAWD holds the projects inside a pair of code braces.",
    background: "#2b1230",
    dock: "top-right",
    mobileDock: "bottom",
  },
  {
    slug: "frame",
    name: "Frame",
    summary: "The projects sit inside a design-tool frame named CAWD.",
    background: "#f4f6fb",
    dock: "top-right",
    mobileDock: "bottom",
  },
  {
    slug: "quarters",
    name: "Quarters",
    summary: "Four quarters of one shape, with the last still open.",
    background: "#1d2a9e",
    dock: "top-right",
    mobileDock: "bottom",
  },
  {
    slug: "tabs",
    name: "Tabs",
    summary: "Layered folder tabs in a soft serif.",
    background: "#f3f5f8",
    dock: "top-right",
    mobileDock: "below-top",
  },
  {
    slug: "thread",
    name: "Thread",
    summary: "A single winding line that carries the projects.",
    background: "#e9e5f6",
    dock: "top-right",
    mobileDock: "under-title",
  },
];
