import localFont from "next/font/local";

export const hanken = localFont({ src: "./fonts/hanken.woff2", weight: "100 900", preload: false });
export const funnel = localFont({ src: "./fonts/funnel.woff2", weight: "300 800", preload: false });
export const familjen = localFont({ src: "./fonts/familjen.woff2", weight: "400 700", preload: false });
export const host = localFont({ src: "./fonts/host.woff2", weight: "300 800", preload: false });
export const fraunces = localFont({
  src: "./fonts/fraunces.woff2",
  weight: "100 900",
  preload: false,
  adjustFontFallback: "Times New Roman",
});
export const instrumentSerif = localFont({
  src: [
    { path: "./fonts/instrument-serif.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-serif-italic.woff2", weight: "400", style: "italic" },
  ],
  preload: false,
  adjustFontFallback: "Times New Roman",
});
export const newsreader = localFont({
  src: "./fonts/newsreader.woff2",
  weight: "200 800",
  preload: false,
  adjustFontFallback: "Times New Roman",
});
export const bodoni = localFont({
  src: [
    { path: "./fonts/bodoni.woff2", weight: "400 900", style: "normal" },
    { path: "./fonts/bodoni-italic.woff2", weight: "400 900", style: "italic" },
  ],
  preload: false,
  adjustFontFallback: "Times New Roman",
});
export const notoDisplay = localFont({
  src: [
    { path: "./fonts/noto-display.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/noto-display-italic.woff2", weight: "100 900", style: "italic" },
  ],
  preload: false,
  adjustFontFallback: "Times New Roman",
  declarations: [{ prop: "font-stretch", value: "62.5% 100%" }],
});
export const gloock = localFont({ src: "./fonts/gloock.woff2", weight: "400", preload: false, adjustFontFallback: "Times New Roman" });
