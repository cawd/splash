import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { funnel } from "@/fonts";
import { Lines } from "./lines";
import s from "./branch.module.css";

export default function Branch() {
  return (
    <div className={`${s.page} ${funnel.className}`}>
      <header className={s.brand}>CAWD</header>
      <main className={s.main}>
        <h1 className={s.title}>
          <span>Creativity</span>{" "}
          <span>
            first.<i className={s.origin} data-origin aria-hidden="true" />
          </span>
        </h1>
        <nav className={s.nav} aria-label="Projects">
          <Lines />
          <ul className={s.list}>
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
