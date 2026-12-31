import { ProjectList } from "@/components/project-list";
import { bodoni } from "@/fonts";
import { Lines } from "./lines";
import s from "./page.module.css";

export default function Page() {
  return (
    <main className={`${s.page} ${bodoni.className}`}>
      <h1 className={s.title}>
        Creativity <em>first.</em>
      </h1>
      <nav className={s.nav} aria-label="Projects">
        <Lines />
        <header className={s.brand}>CAWD</header>
        <ProjectList s={s} />
      </nav>
    </main>
  );
}
