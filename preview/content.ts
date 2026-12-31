export const projects = [
  { name: "CodeWrap", repo: "codewrap-cli", href: "https://github.com/cawd/codewrap-cli" },
  { name: "MLX Chat", repo: "chat-with-mlx", href: "https://github.com/cawd/chat-with-mlx" },
  { name: "Just Push", repo: "justpush", href: "https://github.com/cawd/justpush" },
];

export const soon = "Coming soon";

export type Dock = "bottom" | "top" | "bottom-left" | "top-right" | "below-top" | "middle-right" | "below-brand" | "beside-title";

export const variations: {
  slug: string;
  name: string;
  summary: string;
  background: string;
  dock: Dock;
  mobileDock: Dock;
}[] = [
  {
    slug: "horizon",
    name: "Horizon",
    summary: "A broad vermilion arc rising over a ruled row of projects.",
    background: "#f7f6f2",
    dock: "top-right",
    mobileDock: "below-brand",
  },
  {
    slug: "folio",
    name: "Folio",
    summary: "An editorial page set in serif.",
    background: "#f3efe6",
    dock: "bottom",
    mobileDock: "below-top",
  },
  {
    slug: "signal",
    name: "Signal",
    summary: "A full vermilion field and an oversized wordmark.",
    background: "#ee5c43",
    dock: "top",
    mobileDock: "beside-title",
  },
  {
    slug: "drift",
    name: "Drift",
    summary: "Fine moving lines on charcoal.",
    background: "#121211",
    dock: "top",
    mobileDock: "top-right",
  },
  {
    slug: "halftone",
    name: "Halftone",
    summary: "A crisp Swiss grid above a responsive field of dots.",
    background: "#ffffff",
    dock: "bottom-left",
    mobileDock: "top-right",
  },
];
