import { Arrow } from "@/components/arrow";
import { projects, soon } from "@/content";
import s from "./parts.module.css";

export function Title({ className }: { className?: string }) {
  return (
    <h1 className={`${s.title} ${className ?? ""}`}>
      Creativity <span>first.</span>
    </h1>
  );
}

export function Links({ className }: { className?: string }) {
  return (
    <nav aria-label="Projects" className={`${s.nav} ${className ?? ""}`} data-box="nav">
      <ul>
        {projects.map((p) => (
          <li key={p.repo}>
            <a href={p.href}>
              {p.name}
              <Arrow />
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
