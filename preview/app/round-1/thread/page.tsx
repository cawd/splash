import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { hanken, instrumentSerif, newsreader } from "@/fonts";
import { Line } from "./line";
import s from "./thread.module.css";

export default function Thread() {
  return (
    <div className={`${s.page} ${instrumentSerif.className}`}>
      <header className={`${s.brand} ${hanken.className}`}>CAWD</header>
      <main className={s.main}>
        <h1 className={s.title}>
          Creativity <em>first.</em>
        </h1>
        <nav className={s.nav} aria-label="Projects">
          <Line />
          <ul className={`${s.list} ${newsreader.className}`}>
            {projects.map((p) => (
              <li key={p.repo}>
                <a href={p.href}>
                  {p.name}
                  <Arrow className={s.arrow} />
                </a>
              </li>
            ))}
            <li>
              <span className={s.soon}>{soon}</span>
            </li>
          </ul>
        </nav>
      </main>
    </div>
  );
}
