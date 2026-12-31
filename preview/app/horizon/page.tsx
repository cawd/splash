import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { mona } from "@/fonts";
import s from "./horizon.module.css";

export default function Horizon() {
  return (
    <div className={`${s.page} ${mona.className}`}>
      <header className={s.brand}>CAWD</header>
      <main className={s.main}>
        <div className={s.sky}>
          <h1 className={s.title}>Creativity first.</h1>
          <div className={s.rise} aria-hidden="true">
            <svg className={s.sun} viewBox="0 0 1000 320" preserveAspectRatio="none">
              <path d="M0 320C230 300 400 20 660 0C850 -14 975 120 1000 320V420H0Z" />
            </svg>
          </div>
        </div>
        <nav className={s.ground} aria-label="Projects">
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
