import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { newsreader } from "@/fonts";
import s from "./folio.module.css";

export default function Folio() {
  return (
    <div className={`${s.page} ${newsreader.className}`}>
      <header className={s.head}>
        <span className={s.brand}>CAWD</span>
      </header>
      <main className={s.main}>
        <h1 className={s.title}>
          Creativity <em>first.</em>
        </h1>
        <nav className={s.contents} aria-label="Projects">
          <ol>
            {projects.map((p, i) => (
              <li key={p.repo}>
                <a href={p.href}>
                  <span className={s.num} aria-hidden="true">{i + 1}</span>
                  <span className={s.name}>{p.name}</span>
                  <span className={s.leader} aria-hidden="true" />
                  <Arrow className={s.arrow} />
                </a>
              </li>
            ))}
            <li className={s.soon}>
              <span className={s.num} aria-hidden="true">{projects.length + 1}</span>
              <span className={s.name}>{soon}</span>
            </li>
          </ol>
        </nav>
      </main>
    </div>
  );
}
