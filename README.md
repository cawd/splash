# CAWD

The [CAWD homepage](https://www.cawd.dev) is a static Next.js App Router page. The font and icons are served locally, and the wordmark is drawn on a canvas. The three repository links use standard HTML anchors.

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
- [src/cast](src/cast) draws the CAWD wordmark and its dithered shadow on cobalt. [binary.ts](src/cast/binary.ts) shows binary digits inside the letters around the pointer or a finger. [cast.module.css](src/cast/cast.module.css) holds the layout and the link hover sweep.
- [layout.tsx](src/app/layout.tsx) loads the [Archivo font](public/archivo-license.txt) and sets the page metadata and icons. The favicon files and Apple touch icon live in `public`, and the social preview lives in `src/app`.
