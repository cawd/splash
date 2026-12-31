import localFont from "next/font/local";

export const hanken = localFont({ src: "./fonts/hanken.woff2", weight: "100 900", preload: false });
export const schibsted = localFont({ src: "./fonts/schibsted.woff2", weight: "400 900", preload: false });
export const instrument = localFont({ src: "./fonts/instrument-sans.woff2", weight: "400 700", preload: false });
export const archivo = localFont({
  src: "./fonts/archivo.woff2",
  weight: "100 900",
  preload: false,
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});
export const newsreader = localFont({
  src: [
    { path: "./fonts/newsreader.woff2", weight: "200 800", style: "normal" },
    { path: "./fonts/newsreader-italic.woff2", weight: "200 800", style: "italic" },
  ],
  preload: false,
  adjustFontFallback: "Times New Roman",
});
export const mona = localFont({
  src: "./fonts/mona-sans.woff2",
  weight: "200 900",
  preload: false,
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});
export const funnel = localFont({ src: "./fonts/funnel.woff2", weight: "300 800", preload: false });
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
