import { ProjectList } from "@/components/project-list";
import { schibsted, mono } from "@/fonts";
import { Braces } from "./braces";
import s from "./page.module.css";

export default function Page() {
  return (
    <main className={`${s.page} ${schibsted.className}`}>
      <h1 className={s.title}>Creativity <br />first.</h1>
      <div className={s.block}>
        <header className={`${s.brand} ${mono.className}`}>CAWD</header>
        <nav className={s.nav} aria-label="Projects">
          <Braces />
          <ProjectList s={s} labelClass={mono.className} />
        </nav>
      </div>
    </main>
  );
}
