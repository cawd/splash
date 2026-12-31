import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { instrument } from "@/fonts";
import { Lines } from "./lines";
import s from "./drift.module.css";

export default function Drift() {
  return (
    <div className={`${s.page} ${instrument.className}`}>
      <header className={s.brand}>CAWD</header>
      <div className={s.stage}>
        <Lines className={s.lines} />
      </div>
      <main className={s.main}>
        <h1 className={s.title}>
          Creativity <span>first.</span>
        </h1>
        <nav aria-label="Projects">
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
    </div>
  );
}
