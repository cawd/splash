"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sets } from "@/content";
import s from "./overview.module.css";

const sizes = {
  desktop: { w: 1440, h: 900 },
  mobile: { w: 390, h: 844 },
};
type Mode = keyof typeof sizes;

function Thumb({ href, mode, background }: { href: string; mode: Mode; background: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const { w, h } = sizes[mode];

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={s.thumb} style={{ aspectRatio: `${w} / ${h}`, background }}>
      {width > 0 && (
        <iframe
          src={`${href}?clean`}
          title=""
          aria-hidden="true"
          tabIndex={-1}
          width={w}
          height={h}
          style={{ transform: `scale(${width / w})` }}
        />
      )}
    </div>
  );
}

const names: Record<string, string> = { "": "Hover effects", "/round-3": "Easter eggs", "/round-2": "Dithered set", "/round-1": "Original five" };

export function Overview({ base = "" }: { base?: string }) {
  const { title, intro, variations } = sets.find((set) => set.base === base)!;
  const [mode, setMode] = useState<Mode>("desktop");

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <h1>{title}</h1>
          <p>{intro}</p>
          <p className={s.others}>
            {sets
              .filter((set) => set.base !== base)
              .map((set) => (
                <Link key={set.base} href={set.base || "/"} className={s.other}>
                  {names[set.base]}
                </Link>
              ))}
          </p>
        </div>
        <div className={s.toggle} role="group" aria-label="Preview size">
          {(Object.keys(sizes) as Mode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "desktop" ? "Desktop" : "Mobile"}
            </button>
          ))}
        </div>
      </header>
      <main>
        <ol className={s.grid} data-mode={mode}>
          {variations.map((v, i) => (
            <li key={v.slug}>
              <Link href={`${base}/${v.slug}`} className={s.card}>
                <Thumb href={`${base}/${v.slug}`} mode={mode} background={v.background} />
                <div className={s.caption}>
                  <span className={s.num}>{i + 1}</span>
                  <h2>{v.name}</h2>
                  <p>{v.summary}</p>
                </div>
              </Link>
            </li>
          ))}
          <li className={s.keys}>
            <h2>Keyboard</h2>
            <dl>
              <div><dt><kbd>1</kbd>–<kbd>{variations.length}</kbd></dt><dd>Open a variation</dd></div>
              <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Previous or next</dd></div>
              <div><dt><kbd>H</kbd></dt><dd>Hide or show the switcher</dd></div>
              <div><dt><kbd>Esc</kbd></dt><dd>Back to this overview</dd></div>
            </dl>
          </li>
        </ol>
      </main>
    </div>
  );
}
