"use client";

import { useMeasure } from "@/components/use-measure";
import s from "./page.module.css";

const QUERY = "(max-width: 900px), (max-aspect-ratio: 1/1)";

export function Braces() {
  const [ref, m] = useMeasure<SVGSVGElement>(QUERY);
  const sw = m?.narrow ? 6 : 9;
  const paths: { solid: string; dotted: string; n: number }[] = [];

  if (m) {
    const d = m.narrow ? 18 : 32;
    const c = m.narrow ? 24 : Math.min(42, m.h * 0.08);
    const top = sw;
    const end = m.h - sw;
    const mid = m.h * 0.42;
    const cut = Math.min(Math.max(m.rows[3].top - 4, mid + c), end - c - sw * 5);
    for (const k of [1, -1]) {
      const o = k === 1 ? sw : m.w - sw;
      const x = (v: number) => o + k * v;
      const from = cut + sw * 2.4;
      // Fit a whole number of dots so the last one lands on the tip.
      const n = Math.max(2, Math.round((end - c - from + c * 1.25) / (sw * 2.3)));
      paths.push({
        n,
        solid: `M${x(d * 2)} ${top}C${x(d)} ${top} ${x(d)} ${top + c * 0.4} ${x(d)} ${top + c}V${mid - c}C${x(d)} ${mid - c * 0.3} ${x(d * 0.5)} ${mid} ${x(0)} ${mid}C${x(d * 0.5)} ${mid} ${x(d)} ${mid + c * 0.3} ${x(d)} ${mid + c}V${cut}`,
        dotted: `M${x(d)} ${from}V${end - c}C${x(d)} ${end - c * 0.4} ${x(d)} ${end} ${x(d * 2)} ${end}`,
      });
    }
  }

  return (
    <svg ref={ref} className={s.braces} width={m?.w ?? 0} height={m?.h ?? 0} strokeWidth={sw} aria-hidden="true">
      {paths.map((p) => (
        <g key={p.solid}>
          <path d={p.solid} />
          <path d={p.dotted} pathLength={p.n + 0.01} strokeDasharray="0.005 0.995" />
        </g>
      ))}
    </svg>
  );
}
