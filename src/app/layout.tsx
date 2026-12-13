import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const dmSans = localFont({
  src: "./dm-sans-latin.woff2",
  weight: "100 1000",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.cawd.dev"),
  title: "CAWD — Creativity first.",
  description: "Explore CodeWrap, MLX Chat, and Just Push from CAWD.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "CAWD", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#fcf5e9",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={dmSans.className}>{children}</body>
    </html>
  );
}
