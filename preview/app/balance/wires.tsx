"use client";

import { useMeasure } from "@/components/use-measure";
import s from "./page.module.css";

const QUERY = "(max-width: 900px), (max-aspect-ratio: 1/1)";

// A gently bowed bar between two hanging points.
function bar(x0: number, x1: number, y: number) {
  const bow = Math.min(14, (x1 - x0) * 0.05);
  return `M${x0} ${y}Q${(x0 + x1) / 2} ${y - bow * 2} ${x1} ${y}`;
}
const bowOf = (x0: number, x1: number) => Math.min(14, (x1 - x0) * 0.05);

export function Wires() {
  const [ref, m] = useMeasure<SVGSVGElement>(QUERY);
  const solid: string[] = [];
  let dotted = "";
  let pts: [number, number][] = [];
  const r = m?.narrow ? 13 : 22;

  if (m) {
    const { w, h, rows } = m;
    const cx = w / 2;
    if (m.narrow) {
      // On narrow screens the sculpture cascades down a narrow column and every label shares one axis.
      const xs = [18, 140, 62, 124];
      pts = rows.map((row, i) => [xs[i], row.top + row.height / 2]);
      const gap = rows[1].top - rows[0].top;
      const y1 = pts[0][1] - gap * 0.5;
      const y2 = pts[1][1] - gap * 0.5;
      const y3 = pts[2][1] - gap * 0.5;
      const h3 = (xs[2] + xs[3]) / 2;
      const h2 = (h3 + xs[1]) / 2;
      const h1 = (xs[0] + h2) / 2;
      solid.push(
        `M${h1} 0V${y1 - bowOf(xs[0], h2)}`,
        bar(xs[0], h2, y1),
        `M${xs[0]} ${y1}V${pts[0][1]}`,
        `M${h2} ${y1}V${y2 - bowOf(h3, xs[1])}`,
        bar(h3, xs[1], y2),
        `M${xs[1]} ${y2}V${pts[1][1]}`,
        `M${h3} ${y2}V${y3 - bowOf(xs[2], xs[3])}`,
        bar(xs[2], xs[3], y3),
        `M${xs[2]} ${y3}V${pts[2][1]}`,
      );
      dotted = `M${xs[3]} ${y3}V${pts[3][1]}`;
    } else {
      pts = rows.map((row) => [row.left + row.width / 2, row.top + r]);
      const xs = pts.map((p) => p[0]);
      const a = (xs[0] + xs[1]) / 2;
      const b = (xs[2] + xs[3]) / 2;
      const y1 = h * 0.13;
      const ya = h * 0.3;
      const yb = h * 0.4;
      solid.push(
        `M${cx} 0V${y1 - bowOf(a, b)}`,
        bar(a, b, y1),
        `M${a} ${y1}V${ya - bowOf(xs[0], xs[1])}`,
        `M${b} ${y1}V${yb - bowOf(xs[2], xs[3])}`,
        bar(xs[0], xs[1], ya),
        bar(xs[2], xs[3], yb),
        `M${xs[0]} ${ya}V${pts[0][1]}`,
        `M${xs[1]} ${ya}V${pts[1][1]}`,
        `M${xs[2]} ${yb}V${pts[2][1]}`,
      );
      dotted = `M${xs[3]} ${yb}V${pts[3][1]}`;
    }
  }

  return (
    <svg ref={ref} className={s.wires} width={m?.w ?? 0} height={m?.h ?? 0} aria-hidden="true">
      <path d={dotted} className={s.dotted} />
      {solid.map((d) => (
        <path key={d} d={d} />
      ))}
      {pts.map(([x, y], i) =>
        i === 3 ? (
          <circle key={i} cx={x} cy={y} r={r - 1.5} className={s.hollow} />
        ) : i === 1 ? (
          <path key={i} d={`M${x - r * 1.25} ${y - r * 0.6}H${x + r * 1.25}A${r * 1.25} ${r * 1.25} 0 0 1 ${x - r * 1.25} ${y - r * 0.6}Z`} className={s.weight} />
        ) : i === 2 ? (
          <path key={i} d={`M${x} ${y - r * 1.1}L${x + r * 1.1} ${y}L${x} ${y + r * 1.1}L${x - r * 1.1} ${y}Z`} className={s.weight} />
        ) : (
          <circle key={i} cx={x} cy={y} r={r} className={s.weight} />
        ),
      )}
    </svg>
  );
}
