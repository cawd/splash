import type { CSSProperties } from "react";
import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { fraunces } from "@/fonts";
import s from "./tabs.module.css";

export default function Tabs() {
  return (
    <div className={`${s.page} ${fraunces.className}`}>
      <header className={s.brand}>CAWD</header>
      <main className={s.main}>
        <h1 className={s.title}>Creativity first.</h1>
        <nav className={s.nav} aria-label="Projects">
          <ul className={s.list}>
            {projects.map((p, i) => (
              <li key={p.repo} style={{ "--i": i } as CSSProperties}>
                <div className={s.sheet}>
                  <a href={p.href} className={s.tab}>
                    {p.name}
                    <Arrow className={s.arrow} />
                  </a>
                </div>
              </li>
            ))}
            <li className={s.soon} style={{ "--i": 3 } as CSSProperties}>
              <div className={s.sheet}>
                <span className={s.tab}>{soon}</span>
              </div>
            </li>
          </ul>
        </nav>
      </main>
    </div>
  );
}
