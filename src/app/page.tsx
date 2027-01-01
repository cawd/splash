import s from "@/cast/cast.module.css";
import { Stage } from "@/cast/stage";

const organization = "https://github.com/cawd";

const projects = [
  { name: "LipSync", href: "/lipsync" },
  { name: "CodeWrap", href: `${organization}/codewrap-cli` },
  { name: "MLX Chat", href: `${organization}/chat-with-mlx` },
  { name: "Just Push", href: `${organization}/justpush` },
];

// An arrow drawn on a 7x7 pixel grid.
function Arrow() {
  return (
    <svg className={s.arrow} aria-hidden="true" viewBox="0 0 7 7" fill="currentColor">
      <path d="M2 0h5v5H6V2H5v1H4v1H3v1H2v1H1v1H0V6h1V5h1V4h1V3h1V2h1V1H2z" />
    </svg>
  );
}

export default function Home() {
  return (
    <Stage>
      <header className={s.mark} data-box="mark">
        <span>CAWD</span>
      </header>

      <main className={s.main}>
        <h1 className={s.title}>
          Creativity <span>first.</span>
        </h1>
        <nav aria-label="Projects" className={s.nav}>
          <ul>
            {projects.map(({ name, href }) => (
              <li key={href}>
                <a href={href}>
                  <span className={s.label}>{name}</span>
                  <span className={s.sweep} aria-hidden="true">
                    <span className={s.window}>
                      <span className={s.ramp} />
                    </span>
                  </span>
                  <span className={s.go}>
                    <Arrow />
                  </span>
                </a>
              </li>
            ))}
            <li className={s.soon}>
              <span>Coming soon</span>
            </li>
          </ul>
        </nav>
      </main>
    </Stage>
  );
}
