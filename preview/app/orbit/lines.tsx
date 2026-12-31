"use client";

import { useMeasure } from "@/components/use-measure";
import s from "./page.module.css";

const QUERY = "(max-width: 900px), (max-aspect-ratio: 1/1)";

export function Lines() {
  const [ref, m] = useMeasure<SVGSVGElement>(QUERY);
  return (
    <svg ref={ref} className={s.lines} width={m?.w ?? 0} height={m?.h ?? 0} aria-hidden="true">
      {m && draw(m)}
    </svg>
  );
}

function draw(m: NonNullable<ReturnType<typeof useMeasure>[1]>) {
  const ys = m.rows.map((row) => row.top + row.height / 2);
  const gap = ys[1] - ys[0];
  // Each orbit leaves its ring along a tangent and runs out to one project.
  const cx = m.narrow ? 104 : gap * 4.2;
  const cy = (m.narrow ? m.rows[0].top + gap : ys[0]) - gap * (m.narrow ? 1.3 : 1.2);
  const end = m.narrow ? m.w : m.rows[0].left - 24;
  const dot = m.narrow ? 4 : 5.5;
  return (
    <g>
      {m.rows.map((row, i) => {
        const y = m.narrow ? row.top + row.height : ys[i];
        const r = y - cy;
        const cls = i === 3 ? s.dotted : undefined;
        // Open arcs sweep in from above so they stay clear of the headline and the other lines.
        // On narrow screens every arc begins on the same level, just above the name.
        const lift = Math.min(r, gap * 1.3 + 20);
        const a0 = m.narrow ? Math.PI + Math.asin(lift / r) : (305 * Math.PI) / 180;
        const sx = cx + r * Math.cos(a0);
        const sy = cy + r * Math.sin(a0);
        return (
          <g key={i}>
            <path d={`M${sx} ${sy}A${r} ${r} 0 ${m.narrow ? 0 : 1} 0 ${cx} ${y}H${end}`} className={cls} />
            {!m.narrow && <circle cx={end} cy={y} r={dot} className={i === 3 ? s.hollow : s.node} />}
          </g>
        );
      })}
    </g>
  );
}
