export const projects = [
  { name: "CodeWrap", repo: "codewrap-cli", href: "https://github.com/cawd/codewrap-cli" },
  { name: "MLX Chat", repo: "chat-with-mlx", href: "https://github.com/cawd/chat-with-mlx" },
  { name: "Just Push", repo: "justpush", href: "https://github.com/cawd/justpush" },
];

export const soon = "Coming soon";

export type Dock = "bottom" | "top" | "bottom-left" | "bottom-right" | "top-right" | "below-top" | "middle-right";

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
    summary: "A single line and a rising sun.",
    background: "#f7f7f5",
    dock: "bottom",
    mobileDock: "bottom",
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
    background: "#ed422d",
    dock: "top",
    mobileDock: "middle-right",
  },
  {
    slug: "drift",
    name: "Drift",
    summary: "Fine moving lines on charcoal.",
    background: "#121211",
    dock: "bottom-right",
    mobileDock: "top-right",
  },
  {
    slug: "halftone",
    name: "Halftone",
    summary: "Small, even type above a responsive field of dots.",
    background: "#ffffff",
    dock: "bottom-left",
    mobileDock: "top-right",
  },
];
