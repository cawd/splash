"use client";

import { useMeasure } from "@/components/use-measure";
import s from "./branch.module.css";

const QUERY = "(max-width: 820px), (max-aspect-ratio: 1/1)";

// A level run that changes height through one eased diagonal.
function shift(x0: number, y0: number, x1: number, y1: number, end: number) {
  const k = (x1 - x0) * 0.55;
  return `M${x0} ${y0}C${x0 + k} ${y0} ${x1 - k} ${y1} ${x1} ${y1}H${end}`;
}

export function Lines() {
  const [ref, m] = useMeasure<SVGSVGElement>(QUERY);
  const solid: string[] = [];
  let dotted = "";
  let nodes: [number, number][] = [];
  const sw = m?.narrow ? 4 : 5;
  const r = m?.narrow ? 8 : 10;

  if (m) {
    const ys = m.rows.map((row) => row.top + row.height / 2);
    if (m.narrow) {
      const x = 14;
      const end = 62;
      const bend = Math.min(30, m.rows[0].height / 2 - 2);
      const turn = (y: number, from: number) => `M${x} ${from}V${y - bend}Q${x} ${y} ${x + bend} ${y}H${end}`;
      solid.push(turn(ys[0], 4), turn(ys[1], ys[1] - bend), turn(ys[2], 4));
      dotted = turn(ys[3], ys[2] - bend);
      nodes = ys.map((y) => [end, y]);
    } else {
      const fan = m.w - m.rows[0].width;
      const y0 = ys[2];
      const gap = ys[1] - ys[0];
      // The outer branch leaves the trunk first so the split stays clean.
      const tail = fan - 28;
      const span = Math.min(tail - m.origin - 40, gap * 3.4);
      const a = tail - span;
      solid.push(
        shift(a, y0, a + span * 0.72, ys[0], fan),
        shift(a + span * 0.4, y0, tail, ys[1], fan),
        `M${m.origin} ${y0}H${fan}`,
      );
      dotted = shift(a + span * 0.4, y0, tail, ys[3], fan);
      nodes = ys.map((y) => [fan, y]);
    }
  }

  return (
    <svg ref={ref} className={s.fan} width={m?.w ?? 0} height={m?.h ?? 0} strokeWidth={sw} aria-hidden="true">
      {m && (
        <g className={s.draw}>
          <path d={dotted} className={s.dotted} strokeDasharray={`0.1 ${sw * 2.6}`} />
          {solid.map((d) => (
            <path key={d} d={d} />
          ))}
          {nodes.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} className={i === 3 ? s.hollow : s.node} />
          ))}
        </g>
      )}
    </svg>
  );
}
