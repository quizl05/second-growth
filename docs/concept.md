# Second Growth — concept

## The idea
A shop for houseplants and bare-root saplings. Every order funds replanting a burnt forest slope, and the app shows what you fund: the same scene exists burnt and regrown, and the interface moves you from one to the other — with the cursor on the hero, with progress on a plot, with your own trees on "My forest".

It's a portfolio concept. The brand, the fund, the plots, the coordinates and every number are fictional. No real money moves: checkout and donation end on a demo screen and say so on the button.

## Story in one line per screen
| Screen | What the user feels | Key interaction |
|---|---|---|
| Forest (`/`) | "This slope burnt — and it can come back." | Cursor lens reveals the regrown slope; layers parallax |
| Shop (`/shop`) | "Every plant here plants a tree." | Filters; each card says how many trees / m² it funds |
| Plant page (`/shop/:slug`) | "Same clearing, my plant in it." | Thumbnail strip swaps the plant, scene stays |
| Cart | "My cart plants 5 trees." | Live trees meter |
| Plant a tree (`/plant`) | "I pick the place, the amount, the name." | 4 steps; aerial plot split moves with progress |
| My forest (`/my-forest`) | "That's my corner of the slope." | Island hero, stages, certificate |

## Motion & interaction
- **Hero lens.** Burnt stack is the base; the regrown stack is clipped to a circle at the cursor (radius ~250 px desktop). A thin lichen ring and a mono tag "THIS SLOPE · 2031" follow it. Stage 5 does it with `clip-path`; stage 6 replaces the hard edge with a CSS noise mask: a blotchy, soft-edged `mask-image` drawn once on a canvas, centred on the lens and slowly breathing (scale and turn), with the `clip-path` circle kept as the fallback where `mask-image` is unsupported. Stage 6 also adds Three.js particles (one canvas, particles only, loaded after first paint): ash and a few embers drifting in the burnt area that render as pollen inside the lens. Without WebGL, or with reduced motion, the particle images stand in.
- **Parallax.** Three depths: bg ~6 px, mid ~14 px, fg ~30 px max travel, eased with `gsap.quickTo`. Headline sits between mid and fg so ferns overlap its letters.
- **Touch.** No cursor: a vertical split line + range slider "Drag to see this slope in 2031".
- **Plant page.** Switching plants cross-fades only the plant photo (same clearing), then the text updates. Optional: use `_empty-clearing.webp` as a separate back layer and tilt.
- **Plant a tree.** The aerial plot shows regrown on the right, burnt on the left; the split position = the plot's planted %. Steps slide horizontally; Back/Continue; the last button links to My forest.
- **Reveals.** Headlines rise line by line; HUD panels fade up; product cards stagger in.
- **Reduced motion.** No parallax, no lens animation: hero shows a static 50/50 split; reveals become fades.

## Copy (use as written)
**Forest**
- Headline: "Every order" / *"grows it back."*
- Body: "Plants for your room, saplings for a burnt slope. Every order funds a square metre of replanting — move the lens to see where it goes."
- HUD 1: FIELD PLOT SG-07 · ● LIVE · "Lakeside slope, *burn scar*" · AREA 4.2 ha · CANOPY BY 2031 · PLANTED 3,118 / 9,400 · SPECIES Scots pine · Silver birch · Rowan
- HUD 2: "Your cursor is the lens. Inside it: this slope once the saplings take." · CTA "Plant a tree · from €4"
- Footer line: 61°24′N · 23°51′E — FIELD STATION 07 — SCROLL TO SHOP ↓

**Shop**
- Headline: "Plants that" / *"pay it forward."*
- Intro: "Houseplants for you, bare-root saplings for plot SG-07. Each order funds replanting, shown on every card in square metres."
- Stats: THIS WEEK 412 m² · PLOT SG-07 33% planted
- Filters: All · Saplings · Houseplants · Moss & ferns · Size · Light · "Only items that plant a tree"
- Dark card: NO PLANT NEEDED · "Just plant a tree *on the slope.*" · From €4 →

**Plant page** — from `plants.json`; tag "SAME CLEARING · DIFFERENT PLANT"; button "Add to cart €X"; "This order replants *N m²*" · PLOT SG-07 · N TREES

**Cart** — "THIS CART PLANTS · N TREES · SG-07" · "Checkout · demo, no payment" · Empty: "Nothing in here, *and the slope is still bare.*" / "Pick a plant for your room, or plant a sapling directly for €4."

**Plant a tree**
- Step titles: "Pick a plot *to bring back.*" · "How many *trees?*" · "Whose name *goes on it?*" · "Ready *to plant.*"
- Note: "€4 PER SAPLING · PLANTED BY LOCAL CREWS IN SPRING · CONCEPT PRICING"
- Final button: "Plant N trees — demo, no payment"
- Side note: "Plot, crews and figures are part of a concept. No money is taken."

**My forest**
- Headline: "Your corner" / *"of SG-07."* · counters 17 TREES PLANTED · 5 m² OF SLOPE COVERED
- Tags on the island: SCOTS PINE #3119 · APR 2027 · SILVER BIRCH #3120
- Sensors: SOIL MOISTURE 41% · SURVIVAL RATE 92% · NEXT CHECK MAY 2027
- "From ash *to canopy*": Burnt (DEC 2026) → Saplings in (APR 2027 · NOW) → Thicket (2029) → Canopy (2031)
- Certificate: "Seventeen trees, planted on a burnt slope *for Nikita D.*" · NO. SG07-3119 · Download PDF · Share

## What's deliberately not here
- No real payment fields, no account system, no backend. Cart and "my forest" live in localStorage.
- No real NGO names or logos.
- Only one aerial plot image exists; all four plots reuse it in the concept.
