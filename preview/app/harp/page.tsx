import { ProjectList } from "@/components/project-list";
import { notoDisplay } from "@/fonts";
import { Lines } from "./lines";
import s from "./page.module.css";

export default function Page() {
  return (
    <main className={`${s.page} ${notoDisplay.className}`}>
      <header className={s.brand}>CAWD</header>
      <div className={s.body}>
        <h1 className={s.title}>
          Creativity <em>first.</em>
          <i className={s.origin} data-origin aria-hidden="true" />
        </h1>
        <nav className={s.nav} aria-label="Projects">
          <Lines />
          <ProjectList s={s} />
        </nav>
      </div>
    </main>
  );
}
