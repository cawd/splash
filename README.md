# CAWD

The [CAWD homepage](https://www.cawd.dev) is a static Next.js App Router page. The font and icons are served locally, and the wordmark is drawn on a canvas. The four project links use standard HTML anchors.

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

## LipSync page

[cawd.dev/lipsync](https://www.cawd.dev/lipsync) serves the standalone LipSync landing page. [public/lipsync](public/lipsync) is an unmodified copy of the `site/` folder from the `cawd/lipsync` repository. [route.ts](src/app/lipsync/route.ts) serves its `index.html` at `/lipsync` and points relative `href` and `src` values at `/lipsync/`. The page bypasses the root layout, so it shares no styles or scripts with the rest of the site.

To publish later edits, replace the copy and commit the result:

```sh
rsync -a --delete ../lipsync/site/ public/lipsync/
```

Set `download.url` in `release.js` to a full `https://` URL, or to a path that starts with `/lipsync/`.

[latest.json/route.ts](src/app/lipsync/latest.json/route.ts) serves `latest.json` from the newest LipSync release on GitHub and caches it for about five minutes. The page reads it to show newer versions and release notes without another deploy. When the file is missing or can't be loaded, the page shows what `release.js` holds.

## Content and artwork

- [page.tsx](src/app/page.tsx) contains the project names and their links. “Coming soon” is plain text.
- [src/cast](src/cast) draws the CAWD wordmark and its dithered shadow on cobalt. [binary.ts](src/cast/binary.ts) shows binary digits inside the letters around the pointer or a finger. [cast.module.css](src/cast/cast.module.css) holds the layout and the link hover sweep.
- [layout.tsx](src/app/layout.tsx) loads the [Archivo font](public/archivo-license.txt) and sets the page metadata and icons. The favicon files and Apple touch icon live in `public`, and the social preview lives in `src/app`.
