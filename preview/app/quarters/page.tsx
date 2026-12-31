import { ProjectList } from "@/components/project-list";
import { bricolage } from "@/fonts";
import s from "./page.module.css";

// The open quarter is traced as one outline so it curves cleanly around the hub.
// Units: the whole shape is 1000 wide, each quarter 489, the hub radius 180.
const g = 11;
const hub = 180;
const k = Math.sqrt(hub * hub - g * g) - g;
const d = `M${k} 0H489A489 489 0 0 1 0 489V${k}A${hub} ${hub} 0 0 0 ${k} 0Z`;
function outline(i: number) {
  return i === 3 ? (
    <svg className={s.outline} viewBox="0 0 489 489" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} pathLength={60} />
    </svg>
  ) : null;
}

export default function Page() {
  return (
    <main className={`${s.page} ${bricolage.className}`}>
      <h1 className={s.title}>Creativity <br />first.</h1>
      <div className={s.whole}>
        <header className={s.brand}>CAWD</header>
        <nav className={s.nav} aria-label="Projects">
          <ProjectList s={s} mark={outline} />
        </nav>
      </div>
    </main>
  );
}
