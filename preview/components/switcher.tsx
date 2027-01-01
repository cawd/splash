"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { sets } from "@/content";
import s from "./switcher.module.css";

function setHidden(hidden: boolean) {
  const root = document.documentElement;
  if (hidden) root.dataset.switcher = "hidden";
  else delete root.dataset.switcher;
  try {
    sessionStorage.setItem("switcher", hidden ? "hidden" : "shown");
  } catch {
    // Storage can be unavailable in private browsing.
  }
}

export function Switcher() {
  const pathname = usePathname();
  const router = useRouter();
  const path = pathname.replace(/\.html$|\/$/g, "");
  const { base, variations } = sets.find((set) => set.base && path.startsWith(set.base)) ?? sets[0];
  const home = base || "/";
  const index = variations.findIndex((v) => `${base}/${v.slug}` === path);
  const current = variations[index];

  useEffect(() => {
    if (document.documentElement.dataset.switcher === "off") return;

    const go = (i: number) => {
      const next = variations[(i + variations.length) % variations.length];
      router.push(`${base}/${next.slug}`);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input, [role=dialog]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= variations.length) return go(n - 1);
      if (index < 0) return;
      const key = e.key.toLowerCase();
      if (key === "arrowright" || key === "l") go(index + 1);
      else if (key === "arrowleft" || key === "j") go(index - 1);
      else if (key === "h") setHidden(document.documentElement.dataset.switcher !== "hidden");
      else if (key === "0" || key === "escape" || key === "o") router.push(home);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, router, base, home, variations]);

  if (!current) return null;

  return (
    <div className={s.dock} data-dock={current.dock}>
      <nav className={s.bar} aria-label="Variations">
        <Link href={home} className={s.item} title="All variations (Esc)" aria-label="All variations">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            <path d="M1 1h4v4H1zM7 1h4v4H7zM1 7h4v4H1zM7 7h4v4H7z" />
          </svg>
        </Link>
        <span className={s.rule} />
        {variations.map((v, i) => (
          <Link
            key={v.slug}
            href={`${base}/${v.slug}`}
            className={s.item}
            title={`${v.name} (${i + 1})`}
            aria-label={`${i + 1}. ${v.name}`}
            aria-current={i === index ? "page" : undefined}
          >
            {i + 1}
          </Link>
        ))}
        <span className={s.rule} />
        <button
          type="button"
          className={s.item}
          title="Hide switcher (H)"
          aria-label="Hide switcher"
          onClick={() => setHidden(true)}
        >
          <svg width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      </nav>
      <button
        type="button"
        className={s.restore}
        title="Show switcher (H)"
        aria-label="Show switcher"
        onClick={() => setHidden(false)}
      />
    </div>
  );
}
