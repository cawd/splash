export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      width="0.8em"
      height="0.8em"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M2 10 10 2M3.5 2H10v6.5" />
    </svg>
  );
}
