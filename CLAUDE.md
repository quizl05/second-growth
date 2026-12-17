# Second Growth — plant shop & replanting concept app

Portfolio concept project: a web app for a fictional brand "Second Growth" — a shop for houseplants and saplings where every order funds replanting a burnt forest. The user sees what they fund: key scenes exist in two states, burnt and regrown, and the UI moves between them.
Goal: show modern frontend craft — layered parallax scene with a cursor "lens" reveal, a working cart, a 4-step donation flow with state, data-driven pages, GSAP motion, Three.js for the hero.
Full concept, screens and copy: `docs/concept.md`. Data: `src/content/plants.json`, `src/content/plots.json`.

## Working rules
- Work strictly step by step. Each prompt names ONE step — do that step and nothing else. Do not start the next step.
- After each step, report: what changed (files), anything not done or uncertain, how to check it in the browser.
- Use the `hallmark` skill for all design decisions.
- Design source of truth: exported frames in `/design` (and the live design canvas linked in `design/README.md`). Match them; don't invent new visual styles.
- All UI copy, alt texts, aria labels and meta tags in English.
- Everything is a concept: brand, fund, plots and figures are fictional; payments are demo only. Every pay/checkout button says "demo, no payment". No real organisations, no real payment forms.
- Respect `prefers-reduced-motion` in every animation (reduced = no movement, simple fades; the hero shows a static split instead of the lens).
- Mobile matters: hover effects get tap equivalents; on touch the lens becomes a drag slider.
- Keep dependencies minimal. Ask before adding a library not listed below.
- Test on port 5173 only. If you start a dev or preview server yourself, stop it before reporting and confirm the port is free.
- After finishing a stage: git add, commit with message 'Stage N: <name>', tick it below, then report.

## Stack
Vite + React + TypeScript + Tailwind CSS, gsap + @gsap/react (useGSAP), lenis, react-router-dom, three (vanilla, one canvas for the hero particles only; lazy-loaded after LCP). The hero lens edge is CSS: a canvas-generated noise `mask-image` with a breathing animation, `clip-path` circle as fallback; no reveal shader.
Cart and flow state: React context + localStorage. No state library.

## Design tokens
Colors (sampled from the imagery — don't add other greens):
- Regrown: mist `#EBEAE8` (light ground), haze `#D2D5DB`, sage `#94A184` (product card ground), moss `#5A5A32`, olive `#2E371E` (dark panels), deep fern `#1B1B0A`
- Burnt: charcoal `#15120E` (dark ground), soot `#342F26`, ash `#908E85`, ash light `#E9E4DD`, ember `#E6622F` (burnt state only, sparingly)
- Accent: lichen `#C9E265` — small tags, progress, one CTA per screen. ONLY on dark grounds (fails contrast on mist).
- Text on mist: charcoal; secondary `#342F26` / `#5A5A32`. Text on dark: mist / ash light; secondary `#B9B4AA`.

Type:
- Display: Fraunces (light 300–400, large, tight leading, italic second lines)
- UI/body: Schibsted Grotesk
- Data / HUD labels: IBM Plex Mono (small, uppercase, slight tracking: plot IDs, coordinates, counts, care readouts)

Shapes: pill buttons and nav, 4–6 px radius on cards and panels (instrument feel, not big rounded blocks), hairlines `#CFCAC1` on light / `rgba(233,228,221,.16)` on dark. Glass (blur + dark tint) ONLY for HUD panels over photography.

## Assets — `src/assets/images/`
- `hero/` — layered forest scene, same framing in both states: `forest-{regrown,burnt}-{bg,mid,fg}.webp` (bg opaque; mid and fg transparent; mid already extends to the bottom so no gaps open). Scale layers ~105% so parallax never shows edges.
- `particles/` — `particles-ash.webp` (burnt), `particles-pollen.webp` (regrown); black background, use `mix-blend-mode: screen`.
- `catalog/studio/<slug>.webp` — products on flat sage `#94A184` (4:5) for catalog cards and cart; `monstera-cutout.webp` is transparent and sits on `catalog/extra/card-bg-moss.webp` in the featured card.
- `catalog/forest/<slug>.webp` — each plant on the SAME mossy clearing (4:5) for the plant page; `_empty-clearing.webp` is the clearing without a plant (for a layered/parallax version); `monstera.webp` is 16:9 and a different clearing.
- `catalog/extra/monstera-cutout-depth.webp` — depth map of the cutout (optional).
- `plots/plot-sg07-{burnt,regrown}.webp` — aerial plot, same framing in both states (clip one over the other).
- `my-forest/island-regrown.webp` — floating island = "your plot".
Slugs: monstera, scots-pine, silver-birch, rowan, english-oak, norway-spruce, lady-fern, moss-bowl.

## Routes & page structure
1. Header (all pages) — italic serif logo + mono tag "EST. AFTER THE FIRE", pill nav (Forest / Shop / Plant a tree / My forest), cart pill with lichen count. Floating pills over photography, a bar with hairline on light pages.
2. `/` Forest (hero, 100vh) — burnt scene; a circular lens follows the cursor and shows the regrown scene inside it, with a lichen ring and "THIS SLOPE · 2031" tag. Layers parallax at different depths. Headline "Every order / *grows it back.*" sits between the mid and fg layers. HUD panels: field plot SG-07 data (right top), lens hint + "Plant a tree · from €4" CTA (right bottom). Mono coordinates bottom-left.
3. `/shop` Catalog — headline "Plants that / *pay it forward.*", weekly stats, filter pills (category, size, light, "only items that plant a tree"), grid: featured monstera card (2×2, olive) + product cards + a dark "Just plant a tree on the slope" card.
4. `/shop/:slug` Plant page — big photo on the shared clearing with a thumbnail strip "SAME CLEARING · DIFFERENT PLANT" (switching keeps the scene, swaps the plant); name, blurb, size buttons, add to cart, olive care readout with 5-step bars, "This order replants X m²".
5. Cart drawer — items with qty, olive "THIS CART PLANTS N TREES · SG-07" meter, subtotal, "Checkout · demo, no payment"; empty state with the burnt plot.
6. `/plant` Plant a tree — 4 steps (Plot → Trees → Certificate → Review) on charcoal; plot cards, amount buttons (€4 per tree), name input, summary; right column: aerial plot burnt/regrown split that moves with the plot's progress.
7. `/my-forest` — floating island hero with headline "Your corner / *of SG-07.*", counters, pinned tree tags, sensors HUD; "From ash to canopy" stages; certificate card.

## Stages (update the checkbox when a step is done)
- [x] 1. Project setup (Vite, deps, fonts, Tailwind tokens, routes, folders, assets and content in place)
- [x] 2. Base layout: type scale, global styles, primitives (Container, PillButton, MonoLabel, HudPanel, Hairline)
- [x] 3. Header + nav + cart pill (static), mobile menu
- [x] 4. Forest hero static: both layer stacks, headline between layers, HUD panels
- [x] 5. Hero interaction: cursor lens (clip-path) + layered parallax (gsap quickTo); touch = drag slider
- [x] 6. Hero upgrade: organic lens edge (canvas noise mask-image with breathing; clip-path fallback) + Three.js ash/ember particles that turn to pollen in the regrown area (lazy-loaded after LCP; particle images as fallback)
- [x] 7. Catalog page from plants.json with working filters
- [x] 8. Plant page `/shop/:slug`: same-clearing switcher, sizes, care readout
- [ ] 9. Cart: context + localStorage, drawer, trees meter, empty state
- [ ] 10. Plant a tree flow: 4 steps with state, plot cards, live aerial split, demo submit → My forest
- [ ] 11. My forest page
- [ ] 12. Lenis smooth scroll + GSAP ScrollTrigger sync
- [ ] 13. Page transitions + scroll reveals
- [ ] 14. Mobile pass (390, 360, 768, landscape)
- [ ] 15. Reduced motion + accessibility pass
- [ ] 16. Performance (image sizes, lazy loading, Lighthouse) + deploy prep
