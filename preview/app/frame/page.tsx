import { ProjectList } from "@/components/project-list";
import { instrument, mono } from "@/fonts";
import s from "./page.module.css";

// The unfinished child is only its four corner marks and a pointer still dragging it out.
function mark(i: number) {
  if (i < 3) return null;
  return (
    <>
      <i className={s.corners} />
      <svg className={s.pointer} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 3l16 7-7 2.5L10.5 20z" />
      </svg>
    </>
  );
}

export default function Page() {
  return (
    <main className={`${s.page} ${instrument.className}`}>
      <h1 className={s.title}>Creativity <br className={s.br} />first.</h1>
      <div className={s.canvas}>
        <header className={`${s.brand} ${mono.className}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2v20M16 2v20M2 8h20M2 16h20" /></svg>
          CAWD
        </header>
        <nav className={s.nav} aria-label="Projects">
          <i className={s.h} /><i className={s.h} /><i className={s.h} /><i className={s.h} />
          <ProjectList s={s} mark={mark} />
        </nav>
      </div>
    </main>
  );
}
