import { ProjectList } from "@/components/project-list";
import { host } from "@/fonts";
import s from "./page.module.css";

const faces = ["#5cc6b8", "#8fd8cd", "#bfe8e1", "var(--bg)"];

function plate(i: number) {
  return (
    <svg className={s.plate} viewBox="0 -30 320 220" aria-hidden="true">
      <path d="M0 80V104L160 184L320 104V80L160 160Z" className={s.side} />
      <path d="M160 160V184" />
      <path d="M160 0L320 80L160 160L0 80Z" fill={faces[i]} />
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
