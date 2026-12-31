import type { CSSProperties } from "react";
import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { archivo } from "@/fonts";
import s from "./steps.module.css";

export default function Steps() {
  return (
    <div className={`${s.page} ${archivo.className}`}>
      <header className={s.brand}>CAWD</header>
      <main className={s.main}>
        <h1 className={s.title}>
          Creativity <span>first.</span>
        </h1>
        <nav aria-label="Projects">
          <ol className={s.list}>
            {projects.map((p, i) => (
              <li key={p.repo} style={{ "--i": i } as CSSProperties}>
                <a href={p.href}>
                  {p.name}
                  <Arrow className={s.arrow} />
                </a>
              </li>
            ))}
            <li style={{ "--i": 3 } as CSSProperties}>
              <span className={s.soon}>{soon}</span>
            </li>
          </ol>
        </nav>
      </main>
    </div>
  );
}
