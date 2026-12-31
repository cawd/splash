import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeContent: "center", gap: 12, textAlign: "center" }}>
      <h1 style={{ fontSize: 22, fontWeight: 600 }}>Page not found</h1>
      <Link href="/" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
        See all variations
      </Link>
    </main>
  );
}
