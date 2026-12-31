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
  // Four parallel lanes underline the headline, then open out into one rule per project.
  const end = m.viewport - m.left + 10;
  const x1 = m.rows[0].left;
  return (
    <g>
      {m.rows.map((row, i) => {
        const y = Math.round(row.top + row.height);
        let d: string;
        if (m.narrow) {
          // Lanes run in under the headline, drop down the left edge and turn out one at a time.
          const k = 3 - i;
          const top = Math.round(m.originY + 26 + k * 11);
          const x = 2 + k * 11;
          const r = 50 - k * 11;
          d = `M${end} ${top}H${x + r}A${r} ${r} 0 0 0 ${x} ${top + r}V${y - r}A${r} ${r} 0 0 0 ${x + r} ${y}H${end}`;
        } else {
          const step = Math.max(10, gap * 0.16);
          const first = m.rows[0].top + m.rows[0].height;
          const y0 = Math.round(Math.max(m.originY + 30, Math.min(m.originY + 44, first - gap * 0.4)) + i * step);
          const a = Math.min(m.origin + 60, x1 - 240) - i * step * 2;
          const b = x1 - 30;
          const k = (b - a) * 0.55;
          d = `M${-m.left - 10} ${y0}H${a}C${a + k} ${y0} ${b - k} ${y} ${b} ${y}H${end}`;
        }
        return <path key={i} d={d} className={i === 3 ? s.dotted : undefined} />;
      })}
    </g>
  );
}
