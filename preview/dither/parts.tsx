import { projects, soon } from "@/content";
import s from "./parts.module.css";

export function Title({ className, boxed }: { className?: string; boxed?: boolean }) {
  return (
    <h1 className={`${s.title} ${className ?? ""}`} data-box={boxed ? "title" : undefined}>
      Creativity <span>first.</span>
    </h1>
  );
}

// An arrow drawn on a 7x7 pixel grid.
function PixelArrow() {
  return (
    <svg className={s.arrow} aria-hidden="true" viewBox="0 0 7 7" fill="currentColor" shapeRendering="crispEdges">
      <path d="M2 0h5v5H6V2H5v1H4v1H3v1H2v1H1v1H0V6h1V5h1V4h1V3h1V2h1V1H2z" />
    </svg>
  );
}

export function Links({ className }: { className?: string }) {
  return (
    <nav aria-label="Projects" className={`${s.nav} ${className ?? ""}`} data-box="nav">
      <ul>
        {projects.map((p) => (
          <li key={p.repo}>
            <a href={p.href}>
              <span className={s.label}>{p.name}</span>
              <span className={s.sweep} aria-hidden="true">
                <span className={s.window}>
                  <span className={s.ramp} />
                </span>
              </span>
              <span className={s.go}>
                <PixelArrow />
              </span>
            </a>
          </li>
        ))}
        <li className={s.soon}>
          <span>{soon}</span>
        </li>
      </ul>
    </nav>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return <div className={className} data-box="mark" role="img" aria-label="CAWD" />;
}

export function PickerSlot({ className }: { className?: string }) {
  return <div className={`${s.slot} ${className ?? ""}`} data-picker />;
}
