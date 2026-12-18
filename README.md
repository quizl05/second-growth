# Second Growth

A portfolio concept: a web app for a fictional brand, **Second Growth**, a shop for houseplants and saplings where every
order funds replanting a burnt forest. Key scenes exist in two states, burnt and regrown, and the interface moves
between them.

> Everything here is fictional: the brand, the fund, the plots and every figure. Payments are demo only; no payment is
> ever taken and there are no real organisations or payment forms.

## What's in it

- **Forest** (`/`): a layered, parallax hero. A circular lens follows the cursor and shows the regrown slope inside the
  burnt one (a drag slider on touch, a keyboard slider for everyone, a static split with reduced motion). Ash and pollen
  particles run in a single Three.js canvas that loads after the first paint.
- **Shop** (`/shop`, `/shop/:slug`): a catalog from JSON with working filters, and a plant page on a shared clearing.
- **Cart**: a drawer backed by React context and `localStorage`, with a "this cart plants N trees" meter.
- **Plant a tree** (`/plant`): a four-step donation flow (demo) with a live aerial burnt/regrown split.
- **My forest** (`/my-forest`): your corner of the plot, built from what you ordered and planted, with a printable certificate.
- Smooth scrolling (Lenis), scroll reveals and a "regrowth" page transition (GSAP), all with `prefers-reduced-motion` fallbacks.

## Stack

Vite, React 19, TypeScript, Tailwind CSS v4, react-router-dom, GSAP (`@gsap/react`), Lenis, three (hero particles only).
No state library, no UI kit. Fonts (Fraunces, Schibsted Grotesk, IBM Plex Mono) are self-hosted Latin subsets in `public/fonts`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies. |
| `npm run dev` | Dev server on <http://localhost:5173> (the port is fixed). |
| `npm run typecheck` | `tsc -b`, no emit. |
| `npm run build` | Typecheck, then a production build into `dist/`. |
| `npm run preview` | Serve `dist/` on <http://localhost:5173>. |

## Project layout

```
src/
  assets/images/   hero layers, catalog photos, plots; each with -w<width> variants for srcset
  components/      header, footer, cart drawer, primitives (Container, PillButton, MonoLabel, HudPanel, ...)
  content/         plants.json, plots.json
  lib/             cart, My forest, plant flow, page transitions, reveals, responsive images
  pages/           one file per route (all but the forest are lazy-loaded)
  sections/        page sections: hero, catalog, plant page, plant flow, My forest
  state/           cart and My forest stores, smooth-scroll provider
public/            fonts, favicons, og-image.jpg, robots.txt, site.webmanifest
docs/concept.md    the full concept, screens and copy
design/            exported design frames
```

## Images

Images are WebP, resized to the largest size they are shown at (2x cap). Each has smaller `-w<width>.webp` variants;
`src/lib/image-manifest.json` lists them and `src/lib/responsive.ts` turns them into `srcset`. The sources were
resized once with a throwaway script using `sharp` (not a project dependency); the original, larger files are in git
history. To change an image, replace the base file and its variants, then update the manifest.

## Deploy (Vercel)

`vercel.json` rewrites every route to `index.html` (a single-page app), caches hashed assets and fonts for a year, and
leaves missing files as real 404s. Import the repo in Vercel (framework preset: Vite; build `npm run build`; output
`dist`). Before going live, replace the placeholder `https://second-growth.example/` in `index.html` (canonical, Open
Graph and Twitter tags) and in `public/robots.txt` with the production URL.
