import { ProjectList } from "@/components/project-list";
import { host } from "@/fonts";
import s from "./page.module.css";

const faces = ["#5cc6b8", "#8fd8cd", "#bfe8e1"];

// Each edge of the unbuilt plate is drawn once, with a whole number of dashes.
const open = ["M160 0L320 70", "M320 70L160 140", "M160 140L0 70", "M0 70L160 0", "M0 70V90", "M320 70V90", "M160 140V160", "M0 90L160 160", "M160 160L320 90"];

function plate(i: number) {
  if (i === 3) {
    return (
      <svg className={s.plate} viewBox="0 -30 320 200" aria-hidden="true">
        {open.map((d, k) => (
          <path key={d} d={d} pathLength={k >= 4 && k <= 6 ? 3 : 25} strokeDasharray="1 1" />
        ))}
      </svg>
    );
  }
  return (
    <svg className={s.plate} viewBox="0 -30 320 200" aria-hidden="true">
      <path d="M0 70V90L160 160L320 90V70L160 140Z" className={s.side} />
      <path d="M160 140V160" />
      <path d="M160 0L320 70L160 140L0 70Z" fill={faces[i]} />
    </svg>
  );
}

export default function Page() {
  return (
    <main className={`${s.page} ${host.className}`}>
      <header className={s.brand}>CAWD</header>
      <div className={s.body}>
        <h1 className={s.title}>Creativity <br />first.</h1>
        <nav className={s.nav} aria-label="Projects">
          <ProjectList s={s} mark={plate} />
        </nav>
      </div>
    </main>
  );
}
