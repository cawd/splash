// Browsers can't read GitHub release files directly, so this serves the
// latest release's latest.json to the LipSync page from the same origin.
export const dynamic = "force-dynamic";

const SOURCE =
  "https://github.com/cawd/lipsync/releases/latest/download/latest.json";
const CACHED = "public, s-maxage=300, stale-while-revalidate=3600";

// The page keeps the release written in release.js on any error.
function fail(status: number, error: string, cache: string) {
  return Response.json(
    { error },
    { status, headers: { "Cache-Control": cache } },
  );
}

export async function GET() {
  try {
    const upstream = await fetch(SOURCE, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (upstream.status === 404) {
      return fail(404, "No release data published", CACHED);
    }
    if (upstream.ok) {
      const data: unknown = await upstream.json();
      if (data && typeof data === "object" && "version" in data) {
        return Response.json(data, { headers: { "Cache-Control": CACHED } });
      }
    }
  } catch {
    // Network errors, timeouts and invalid JSON all end up below.
  }
  return fail(502, "Release data unavailable", "no-store");
}
