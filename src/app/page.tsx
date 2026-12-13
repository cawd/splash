const organization = "https://github.com/cawd";

const projects = [
  { name: "CodeWrap", repo: "codewrap-cli" },
  { name: "MLX Chat", repo: "chat-with-mlx" },
  { name: "Just Push", repo: "justpush" },
];

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="1em"
      height="1em"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M3.5 16.5 16 4M4 4h12v12" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="poster">
      <header className="wordmark">CAWD</header>

      <main>
        <h1>
          Creativity <span>first.</span>
        </h1>
        <nav aria-label="Projects">
          <ul>
            {projects.map(({ name, repo }) => (
              <li key={repo}>
                <a href={`${organization}/${repo}`}>
                  {name} <Arrow />
                </a>
              </li>
            ))}
            <li className="soon">Coming soon</li>
          </ul>
        </nav>
      </main>
    </div>
  );
}
