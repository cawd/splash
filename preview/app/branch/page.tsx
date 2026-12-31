import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import { funnel } from "@/fonts";
import s from "./branch.module.css";

// Rows are 100 units tall; the trunk enters level with the third row.
const curve = (i: number) => {
  const y = 50 + i * 100;
  return `M0 250C170 250 150 ${y} 320 ${y}`;
};

export default function Branch() {
  return (
    <div className={`${s.page} ${funnel.className}`}>
      <header className={s.brand}>CAWD</header>
      <main className={s.main}>
        <h1 className={s.title}>
          <span>Creativity</span>{" "}
          <span className={s.second}>
            first.<i className={s.trunk} aria-hidden="true" />
          </span>
        </h1>
        <nav className={s.nav} aria-label="Projects">
          <svg className={s.fan} viewBox="0 0 320 400" preserveAspectRatio="none" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={curve(i)} className={i === 3 ? s.dotted : undefined} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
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
