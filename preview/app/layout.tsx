import type { Metadata } from "next";
import { Switcher } from "@/components/switcher";
import { hanken } from "@/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "CAWD — Creativity first.",
  description: "Explore CodeWrap, MLX Chat, and Just Push from CAWD.",
  robots: { index: false, follow: false },
};

// Runs before first paint so a hidden switcher never flashes.
const boot = `(function(){var d=document.documentElement;try{if(new URLSearchParams(location.search).has("clean")||window.self!==window.top){d.dataset.switcher="off"}else if(sessionStorage.getItem("switcher")==="hidden"){d.dataset.switcher="hidden"}}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className={hanken.className}>
        {children}
        <Switcher />
      </body>
    </html>
  );
}
