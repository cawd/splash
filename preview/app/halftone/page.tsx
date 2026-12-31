import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { schibsted } from "@/fonts";
import { Dots } from "./dots";
import s from "./halftone.module.css";

export default function Halftone() {
  return (
    <div className={`${s.page} ${schibsted.className}`} data-grid>
      <header className={s.brand}>CAWD</header>
      <main className={s.main}>
        <h1 className={s.title}>Creativity first.</h1>
        <nav aria-label="Projects" className={s.nav}>
          <ul className={s.list}>
            {projects.map((p) => (
              <li key={p.repo}>
                <a href={p.href}>
                  {p.name}
                  <Arrow className={s.arrow} />
                </a>
              </li>
            ))}
            <li className={s.soon}>{soon}</li>
          </ul>
        </nav>
      </main>
      <div className={s.field}>
        <Dots className={s.dots} />
      </div>
    </div>
  );
}
