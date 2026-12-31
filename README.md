# CAWD

The [CAWD homepage](https://www.cawd.dev) is a static Next.js App Router page. The font, icons, and Sweep artwork are served locally. The three repository links use standard HTML anchors.

## Local development

Use Node.js 26 as specified in `.nvmrc`, then run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Check the production build

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

The TypeScript 7 CLI runs the type check. TypeScript 6 provides the compiler API used by the lint tooling.

## Content and artwork

- [page.tsx](src/app/page.tsx) contains the project names and GitHub repository paths. “Coming soon” is plain text.
- [globals.css](src/app/globals.css) draws the `#ED422D` circle over the original [paper and ink](src/app/sweep.webp). The circle and heading share the same position and radius through `--dot`. The heading turns white inside the circle, which stays centered at 71% across and 35% down and never exceeds 226px in diameter.
- [layout.tsx](src/app/layout.tsx) loads the [DM Sans font](public/dm-sans-license.txt) and sets the page metadata. The browser icons, Apple touch icon, and social preview live alongside it in `src/app`.

## Landing variations preview

[preview/](preview) is a separate static Next.js app with alternative homepage designs. The root route shows five versions of the Cast design, each with a different hover effect that follows the pointer across the wordmark. The earlier easter egg interactions live under `/round-3`, the dithered variations under `/round-2` and the five original designs under `/round-1`. Every page is marked `noindex`.

```sh
npm run preview:dev
npm run preview:build
```

Press `1`–`5`, the arrow keys, or `J` and `L` to switch designs, `H` to hide or show the switcher, and `Esc`, `0`, or `O` to return to the overview. Add `?clean` to any route to omit the switcher. Content and the list of designs live in [preview/content.ts](preview/content.ts).

The Cast versions share one fixed cobalt palette. The hover effects live in [preview/riffs/riffs.ts](preview/riffs/riffs.ts) and the earlier interactions in [preview/eggs/effects.ts](preview/eggs/effects.ts). Both respect reduced motion.

Each dithered variation under `/round-2` has a **Color** picker. The chosen color is remembered in the browser and added to the URL as `?color=rrggbb`. [preview/dither/color.ts](preview/dither/color.ts) derives readable text and accent colors from it, and [preview/dither/scenes.ts](preview/dither/scenes.ts) draws each design.

`npm run preview:deploy` publishes the build to the `cawd-landing-variations` Cloudflare Worker at `new-landing.parkersmith.io`, as configured in [preview/wrangler.jsonc](preview/wrangler.jsonc).
