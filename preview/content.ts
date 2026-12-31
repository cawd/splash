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
    slug: "thread",
    name: "Thread",
    summary: "A single winding line that carries the projects.",
    background: "#e9e5f6",
    dock: "top-right",
    mobileDock: "under-title",
  },
  {
    slug: "tabs",
    name: "Tabs",
    summary: "Layered folder tabs in a soft serif.",
    background: "#f1ece2",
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
    slug: "orbit",
    name: "Orbit",
    summary: "Rings around CAWD run out to each project.",
    background: "#101d3a",
    dock: "top-right",
    mobileDock: "bottom",
  },
  {
    slug: "lanes",
    name: "Lanes",
    summary: "Parallel lanes under the headline open into one rule per project.",
    background: "#f6eee3",
    dock: "top-right",
    mobileDock: "bottom",
  },
  {
    slug: "harp",
    name: "Harp",
    summary: "A curved neck holds one string for each project.",
    background: "#e7eef6",
    dock: "top-right",
    mobileDock: "bottom",
  },
];
