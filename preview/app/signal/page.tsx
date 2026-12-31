import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { archivo } from "@/fonts";
import s from "./signal.module.css";

export default function Signal() {
  return (
    <div className={`${s.page} ${archivo.className}`}>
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
      <div className={s.mark} role="img" aria-label="CAWD">
        <svg className={s.wide} viewBox="55 -699 3760 711" aria-hidden="true">
          <text x="0" y="0" dx="0 -40 -35 5">CAWD</text>
        </svg>
        <svg className={s.narrow} viewBox="0 -699 1788 1462" aria-hidden="true">
          <text x="-56" y="0" dx="0 -40" textLength="1872" lengthAdjust="spacingAndGlyphs">CA</text>
          <text x="-8" y="763" className={s.second} textLength="1848" lengthAdjust="spacingAndGlyphs">WD</text>
        </svg>
      </div>
    </div>
  );
}
