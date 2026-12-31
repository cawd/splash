"use client";

import { useMeasure } from "@/components/use-measure";
import s from "./thread.module.css";

const QUERY = "(max-width: 860px), (max-aspect-ratio: 1/1)";

export function Line() {
  const [ref, m] = useMeasure<SVGSVGElement>(QUERY);
  const sw = m?.narrow ? 2 : 2.5;
  // Snap horizontal runs to the pixel grid so every run has the same weight.
  const snap = (v: number) => Math.round(v) + (m?.narrow ? 0 : 0.5);
  let solid = "";
  let dotted = "";

  if (m) {
    const lanes = 4;
    const row = m.h / lanes;
    const r = row / 2;
    // On desktop the line begins beside the headline; on mobile it enters from the screen edge.
    const start = m.narrow ? -m.left - 10 : 0;
    const out = m.viewport - m.left + 10;
    const right = m.w - r - sw / 2;
    const left = r + sw / 2;
    const stop = Math.round(m.w * 0.6);

    solid = `M${start} ${snap(0)}`;
    for (let i = 0; i < lanes; i++) {
      const y0 = snap(i * row);
      const y1 = snap((i + 1) * row);
      const rr = (y1 - y0) / 2;
      solid += i % 2 === 0 ? `H${right}A${rr} ${rr} 0 0 1 ${right} ${y1}` : `H${left}A${rr} ${rr} 0 0 0 ${left} ${y1}`;
    }
    solid += `H${stop}`;
    dotted = `M${stop + 10} ${snap(m.h)}H${out}`;
  }

  return (
    <svg ref={ref} className={s.line} width={m?.w ?? 0} height={m?.h ?? 0} strokeWidth={sw} aria-hidden="true">
      <path d={solid} />
      <path d={dotted} strokeDasharray={`0.1 ${10}`} />
    </svg>
  );
}
