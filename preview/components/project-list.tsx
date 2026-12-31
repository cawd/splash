import type { CSSProperties, ReactNode } from "react";
import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";

// The three project links followed by the plain-text placeholder.
export function ProjectList({
  s,
  mark,
  labelClass,
}: {
  s: Record<string, string>;
  mark?: (i: number) => ReactNode;
  labelClass?: string;
}) {
  const style = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <ul className={s.list}>
      {projects.map((p, i) => (
        <li key={p.repo} style={style(i)}>
          <a href={p.href} className={s.item}>
            {mark?.(i)}
            <span className={`${s.label} ${labelClass ?? ""}`}>
              {p.name}
              <Arrow className={s.arrow} />
            </span>
          </a>
        </li>
      ))}
      <li className={s.soon} style={style(3)}>
        <span className={s.item}>
          {mark?.(3)}
          <span className={`${s.label} ${labelClass ?? ""}`}>{soon}</span>
        </span>
      </li>
    </ul>
  );
}
