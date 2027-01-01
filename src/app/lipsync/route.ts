import { readFileSync } from "node:fs";
import { join } from "node:path";

// Serves the standalone LipSync page outside the root layout, so neither
// site's styles or scripts reach the other.
export const dynamic = "force-static";

// Relative href/src values. Skips empty values, fragments, queries,
// root-relative paths and URLs with a scheme.
const RELATIVE_URL =
  /(\s(?:href|src)=["'])(?![#?/]|[a-z][a-z\d+.-]*:)(?:\.\/)?(?=[^"'])/gi;

export function GET() {
  const html = readFileSync(
    join(process.cwd(), "public/lipsync/index.html"),
    "utf8",
  );

  // At /lipsync, relative URLs would otherwise resolve against the site root.
  return new Response(html.replace(RELATIVE_URL, "$1/lipsync/"), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
