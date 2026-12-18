import { useLayoutEffect, useRef, type Ref } from 'react'
import gsap from 'gsap'
import Container from '../../components/Container.tsx'
import PillButton from '../../components/PillButton.tsx'
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery.ts'
import { cn } from '../../lib/cn.ts'
import Line from '../../components/Line.tsx'
import { pinSpots, type ForestSummary, type PlantedTree } from '../../lib/myForest.ts'
import { imgAttrs, responsiveImage } from '../../lib/responsive.ts'

const island = responsiveImage('my-forest/island-regrown')
const burntAerial = responsiveImage('plots/plot-sg07-burnt-960')

/** Count-up length (delay included, ≤ 1s); figures under COUNT_MIN just appear. */
const COUNT_S = 0.85
const COUNT_DELAY_S = 0.15
const COUNT_MIN = 10

/*
  Hero as the frame (05 My forest): the sky gradient fills the section; the island photo (16:9, never
  cropped, so the pins stay on their trees) fades in from the left. 768+: headline top left, counters
  bottom left, sensors bottom right, all over the sky. Phones: a column, the island between headline
  and counters.
*/
const heroFrame = 'relative overflow-hidden my-forest-sky text-charcoal'
const heroColumn = 'relative flex flex-col pt-24 pb-10 md:static md:h-full md:pt-[clamp(7.5rem,11vw,10rem)] md:pb-14'
const headline = 'type-display-m md:text-[clamp(3.5rem,1.6rem+4.6vw,5.5rem)]'

/** Counts up from 0 on load. Under 10, or with reduced motion: the figure as it is. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = usePrefersReducedMotion()
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || reduced || value < COUNT_MIN) return
    const proxy = { v: 0 }
    el.textContent = '0'
    const tween = gsap.to(proxy, {
      v: value,
      duration: COUNT_S,
      delay: COUNT_DELAY_S,
      ease: 'power2.out',
      onUpdate: () => void (el.textContent = String(Math.round(proxy.v))),
    })
    return () => {
      tween.kill()
      el.textContent = String(value)
    }
  }, [value, reduced])
  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  )
}

function Counter({ value, unit, label }: { value: number; unit?: string; label: string }) {
  return (
    <div>
      <p className="font-display text-[clamp(3rem,2.1rem+2.6vw,4.5rem)] leading-none font-light" aria-hidden="true">
        <CountUp value={value} />
        {unit && <span className="ml-1.5 text-[0.45em]">{unit}</span>}
      </p>
      <p className="mt-1.5 type-mono">
        <span className="sr-only">
          {value} {unit === 'm²' ? 'square metres' : ''}{' '}
        </span>
        {label}
      </p>
    </div>
  )
}

/*
  Tag placement. 1024+: the label runs right of the dot (left of it past 65% of the frame, where it would
  leave the screen). Below 1024, where the island is small: the label hangs above the dot for the upper tag and below it for the lower one,
  so two labels can never overlap; it starts at the dot on the left half and ends at it on the right half.
*/
const TAG_DESKTOP = {
  right: 'lg:flex-row lg:items-center lg:translate-x-[-5px] lg:-translate-y-1/2',
  left: 'lg:flex-row-reverse lg:items-center lg:translate-x-[calc(-100%+5px)] lg:-translate-y-1/2',
}
const TAG_PHONE = {
  'above-start': 'flex-col-reverse items-start translate-x-[-5px] translate-y-[calc(-100%+5px)]',
  'above-end': 'flex-col-reverse items-end translate-x-[calc(-100%+5px)] translate-y-[calc(-100%+5px)]',
  'below-start': 'flex-col items-start translate-x-[-5px] translate-y-[-5px]',
  'below-end': 'flex-col items-end translate-x-[calc(-100%+5px)] translate-y-[-5px]',
}

interface TagProps {
  tree: PlantedTree
  spot: { x: number; y: number }
  withSeason: boolean
  /** Below 1024: the upper of the two tags puts its label above the dot. */
  upper: boolean
}

/** "SCOTS PINE #3119 · APR 2027": a lichen dot on the tree and a charcoal tag. */
function TreeTag({ tree, spot, withSeason, upper }: TagProps) {
  const phone = TAG_PHONE[`${upper ? 'above' : 'below'}-${spot.x > 50 ? 'end' : 'start'}` as const]
  return (
    <li
      style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
      className={cn('absolute flex gap-1.5 whitespace-nowrap md:gap-2', phone, TAG_DESKTOP[spot.x > 65 ? 'left' : 'right'])}
    >
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-lichen outline-2 outline-charcoal" />
      <span className="rounded-xs bg-charcoal px-2 py-1.5 type-mono-xs text-ash-light md:px-2.5">
        {tree.species} #{tree.no}
        {withSeason && ` · ${tree.season}`}
      </span>
    </li>
  )
}

function Sensors({ summary }: { summary: ForestSummary }) {
  const rows: [string, string][] = [
    ['Soil moisture', summary.sensors.soilMoisture],
    ['Survival rate', summary.sensors.survival],
    ['Next check', summary.sensors.nextCheck],
  ]
  return (
    <section
      aria-label={`Plot ${summary.plot.id} sensors`}
      data-reveal="fade"
      data-reveal-delay="0.45"
      className="w-full rounded-panel bg-olive px-5 py-4 text-ash-light md:w-70 md:hud-glass md:px-5 md:py-4.5"
    >
      <div className="flex justify-between gap-4 type-mono text-lichen">
        <span>{summary.plot.id} · Sensors</span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-lichen" />
          Live
        </span>
      </div>
      <dl className="mt-3 flex flex-col gap-2.5 type-mono">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-on-dark-muted md:text-ash-light">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

interface HeroProps {
  summary: ForestSummary
  headingRef: Ref<HTMLHeadingElement>
}

export default function MyForestHero({ summary, headingRef }: HeroProps) {
  const spots = pinSpots(summary.latestTrees)
  // The tag nearer the top; below 1024 its label goes above its dot, the other one's below.
  const upperIndex = spots.reduce((best, s, i) => (s.y < spots[best].y ? i : best), 0)
  return (
    <section aria-labelledby="my-forest-title" className={cn(heroFrame, 'md:h-[max(36rem,min(100svh,48.6vw))]')}>
      {/* Phones: a band in the column (order 2). 768+: fills the section behind the text. */}
      <Container className={heroColumn}>
        <h1 id="my-forest-title" ref={headingRef} tabIndex={-1} data-reveal="lines" className={cn(headline, 'relative z-10 outline-none')}>
          <Line>Your corner</Line> <Line className="type-italic-line text-olive">of {summary.plot.id}.</Line>
        </h1>

        <div className="relative -mx-4 mt-4 aspect-5/4 overflow-hidden max-md:island-mask-band md:static md:m-0 md:aspect-auto md:overflow-visible">
          <div className="absolute top-1/2 left-1/2 aspect-video w-[160%] -translate-1/2 md:right-[-4%] md:left-auto md:w-[82%] md:translate-x-0 md:island-mask-side">
            <img
              {...imgAttrs(island, '(min-width: 768px) 82vw, 160vw')}
              alt={`Your plot ${summary.plot.id} shown as a floating island of young pines, birch and fern`}
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover"
            />
            {summary.latestTrees.length > 0 && (
              <ul aria-label="Your newest trees">
                {summary.latestTrees.map((tree, i) => (
                  <TreeTag
                    key={tree.no + tree.plot}
                    tree={tree}
                    spot={spots[i]}
                    withSeason={i === 0}
                    upper={i === upperIndex}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="relative z-10 mt-6 flex flex-col gap-8 md:mt-auto md:flex-row md:items-end md:justify-between">
          <div className="flex gap-10 md:gap-12">
            <Counter value={summary.trees} label={summary.trees === 1 ? 'Tree planted' : 'Trees planted'} />
            <Counter value={summary.m2} unit="m²" label="Of slope covered" />
          </div>
          <Sensors summary={summary} />
        </div>
      </Container>
    </section>
  )
}

/** Nothing planted yet: the same frame, the burnt plot where the island will be. */
export function EmptyForestHero({ headingRef }: { headingRef: Ref<HTMLHeadingElement> }) {
  return (
    <section aria-labelledby="my-forest-title" className={cn(heroFrame, 'md:h-[max(36rem,100svh)]')}>
      <Container className={heroColumn}>
        <div className="relative z-10 max-w-[36rem]">
          <h1 id="my-forest-title" ref={headingRef} tabIndex={-1} data-reveal="lines" className={cn(headline, 'outline-none')}>
            <Line>Your corner</Line> <Line className="type-italic-line text-olive">isn’t planted yet.</Line>
          </h1>
          <p className="mt-5 max-w-[26rem] type-body text-soot">
            Every order and every tree you plant shows up here, on a slope that burnt.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <PillButton to="/plant" variant="dark" size="lg" arrow>
              Plant a tree
            </PillButton>
            <PillButton to="/shop" variant="outline" size="lg">
              Browse plants
            </PillButton>
          </div>
        </div>

        <div className="relative -mx-4 mt-6 aspect-4/3 md:absolute md:top-[18%] md:right-[5%] md:m-0 md:w-[min(46%,44rem)]">
          <img
            {...imgAttrs(burntAerial, '(min-width: 768px) 44vw, 100vw')}
            alt="Plot SG-07 from above, still burnt"
            decoding="async"
            className="absolute inset-0 size-full object-cover burnt-patch-mask"
          />
        </div>
      </Container>
    </section>
  )
}
