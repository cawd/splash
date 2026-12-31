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
  // One curved neck runs out from under the headline and holds four strings, one per project.
  const end = m.viewport - m.left + 10;
  const yAt = (i: number) => Math.round(m.rows[i].top + m.rows[i].height);
  const span = m.narrow ? 84 : Math.min(m.rows[0].left - 120, 460);
  const top = Math.round(m.originY + (m.narrow ? 26 : 34));
  const yB = yAt(3) + gap * 0.3;
  // Cubic bezier for the neck, sampled so each string starts exactly on it.
  const p = m.narrow
    ? [[6, top], [6, top + (yB - top) * 0.6], [6 + span, yB - (yB - top) * 0.45], [6 + span, yB]]
    : [[4, top], [span * 0.55, top], [span * 0.45, yB - gap * 0.6], [span, yB]];
  const at = (t: number) =>
    [0, 1].map((k) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k]);
  const xAt = (y: number) => {
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (at(mid)[1] < y) lo = mid;
      else hi = mid;
    }
    return at(lo)[0];
  };
  const neck = `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`;
  return (
    <g>
      <path d={neck} className={s.neck} />
      {m.rows.map((_, i) => {
        const y = yAt(i);
        const x = xAt(y);
        return (
          <g key={i}>
            <path d={`M${x} ${y}H${end}`} className={i === 3 ? s.dotted : undefined} />
            <circle cx={x} cy={y} r={m.narrow ? 4.5 : 6} className={i === 3 ? s.hollow : s.node} />
          </g>
        );
      })}
    </g>
  );
}
