import { ProjectList } from "@/components/project-list";
import { familjen } from "@/fonts";
import { Wires } from "./wires";
import s from "./page.module.css";

export default function Page() {
  return (
    <main className={`${s.page} ${familjen.className}`}>
      <h1 className={s.title}>Creativity <br />first.</h1>
      <div className={s.mobile}>
        <header className={s.brand}>CAWD</header>
        <nav className={s.nav} aria-label="Projects">
          <Wires />
          <ProjectList s={s} />
        </nav>
      </div>
    </main>
  );
}
