import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery.ts'
import { cn } from '../../lib/cn.ts'
import { formatPercentFine, plantedPercent } from '../../lib/plantFlow.ts'
import type { Plot } from '../../lib/types.ts'
import { imgAttrs, responsiveImage } from '../../lib/responsive.ts'

const burntAerial = responsiveImage('plots/plot-sg07-burnt-960')
const regrownAerial = responsiveImage('plots/plot-sg07-regrown-960')
const ASIDE_SIZES = '(min-width: 768px) 40vw, 100vw'

const LINE_S = 0.6

/**
 * Keeps the regrown layer and the lichen line at `pct` (share regrown, from the right edge).
 * Tweens between values; jumps with reduced motion. Only clip-path and transform change.
 */
function useSplit(pct: number) {
  const regrownRef = useRef<HTMLImageElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const current = useRef<number | null>(null)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    const regrown = regrownRef.current
    const line = lineRef.current
    if (!regrown || !line) return
    const apply = (p: number) => {
      const edge = 100 - p
      regrown.style.clipPath = `inset(0 0 0 ${edge}%)`
      line.style.transform = `translateX(${edge}%)`
      current.current = p
    }
    if (current.current === null || reduced) {
      apply(pct)
      return
    }
    const proxy = { p: current.current }
    const tween = gsap.to(proxy, { p: pct, duration: LINE_S, ease: 'power2.inOut', onUpdate: () => apply(proxy.p) })
    return () => void tween.kill()
  }, [pct, reduced])

  return { regrownRef, lineRef }
}

interface PlotAsideProps {
  plot: Plot
  /** Trees in the draft; shown and projected only once `project` is on (step 2 on). */
  trees: number | null
  project: boolean
  className?: string
}

/** "Your plot": the aerial split, its figures and the concept note. On phones: the image only. */
export default function PlotAside({ plot, trees, project, className }: PlotAsideProps) {
  const now = plantedPercent(plot)
  const adding = project && trees !== null ? trees : 0
  const after = plantedPercent(plot, adding)
  const { regrownRef, lineRef } = useSplit(project ? after : now)
  const projecting = project && trees !== null

  const label = projecting
    ? `Aerial view of plot ${plot.id}: ${formatPercentFine(now)} planted now, ${formatPercentFine(after)} with your trees`
    : `Aerial view of plot ${plot.id}: ${formatPercentFine(now)} planted`

  return (
    <aside
      aria-label="Your plot"
      className={cn(
        // 768–1119 the aside sits under the step: image left, figures and note right. Beside the step from 1120: stacked.
        'flex min-w-0 flex-col gap-4 md:grid md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-8 lgx:flex',
        className,
      )}
    >
      <div
        role="img"
        aria-label={label}
        data-reveal="media"
        className="relative h-48 overflow-hidden rounded-card bg-soot md:row-span-2 md:h-auto md:aspect-4/3"
      >
        <img {...imgAttrs(burntAerial, ASIDE_SIZES)} alt="" decoding="async" className="absolute inset-0 size-full object-cover" />
        <img
          ref={regrownRef}
          {...imgAttrs(regrownAerial, ASIDE_SIZES)}
          alt=""
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
        <div ref={lineRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-lichen" />
        </div>
        {/* Desktop: which side is which. Phone: the figures, since the rows below are desktop only. */}
        <span aria-hidden="true" className="absolute top-3 left-3 hidden rounded-xs bg-charcoal px-2 py-1 type-mono-xs md:block">
          Burnt ← → regrown
        </span>
        <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 rounded-xs bg-charcoal px-2 py-1 type-mono-xs md:hidden">
          {plot.id} · {formatPercentFine(now)}
          {projecting && ` → ${formatPercentFine(after)}`}
        </span>
      </div>

      <dl className="hidden flex-col gap-2.5 type-mono md:flex">
        <div className="flex justify-between gap-4">
          <dt className="text-on-dark-muted">Plot</dt>
          <dd className="text-right">
            {plot.id} · {plot.name}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-on-dark-muted">Planted now</dt>
          <dd>{formatPercentFine(now)}</dd>
        </div>
        {projecting && (
          <>
            <div className="flex justify-between gap-4">
              <dt className="text-on-dark-muted">Your trees</dt>
              <dd className="text-lichen">+{trees}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-on-dark-muted">After</dt>
              <dd>{formatPercentFine(after)}</dd>
            </div>
          </>
        )}
      </dl>
      <p className="hidden type-small text-on-dark-muted md:block">Plot, crews and figures are part of a concept. No money is taken.</p>
    </aside>
  )
}
