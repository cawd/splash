export const projects = [
  { name: "CodeWrap", repo: "codewrap-cli", href: "https://github.com/cawd/codewrap-cli" },
  { name: "MLX Chat", repo: "chat-with-mlx", href: "https://github.com/cawd/chat-with-mlx" },
  { name: "Just Push", repo: "justpush", href: "https://github.com/cawd/justpush" },
];

export const soon = "Coming soon";

export type Dock = "top" | "top-right";

export const variations: {
  slug: string;
  name: string;
  summary: string;
  background: string;
  dock: Dock;
}[] = [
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
