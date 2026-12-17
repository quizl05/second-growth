import { cn } from '../../lib/cn.ts'
import Line from '../../components/Line.tsx'
import { pad2 } from '../../lib/plantFlow.ts'
import { formatPercentFine } from '../../lib/plantFlow.ts'
import type { ForestSummary } from '../../lib/myForest.ts'
import burntAerial from '../../assets/images/plots/plot-sg07-burnt-960.webp'
import regrownAerial from '../../assets/images/plots/plot-sg07-regrown-960.webp'
import island from '../../assets/images/my-forest/island-regrown.webp'

const tile = 'relative block aspect-square w-full overflow-hidden rounded-panel bg-haze'
const img = 'absolute inset-0 size-full object-cover'

/** Burnt → saplings in (now) → thicket → canopy. The current stage is outlined; stages ahead are faded. */
export default function GrowthStages({ summary, className }: { summary: ForestSummary; className?: string }) {
  const currentIndex = Math.max(
    0,
    summary.stages.findIndex((s) => s.current),
  )
  // The burnt share of the "now" tile: whatever of the plot is not planted yet, the visitor's trees included.
  const burntShare = 100 - summary.plotPercent

  return (
    <section aria-labelledby="stages-title" className={cn('flex min-w-0 flex-col gap-5', className)}>
      <h2 id="stages-title" data-reveal="lines" className="type-h2">
        <Line inline>From ash</Line> <Line inline className="italic">to canopy</Line>
      </h2>
      <ol className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4">
        {summary.stages.map((stage, i) => {
          const now = i === currentIndex
          const ahead = i > currentIndex
          const date = now ? (summary.latestTrees[0]?.season ?? stage.date) : stage.date
          return (
            <li key={stage.label} aria-current={now ? 'step' : undefined} className="flex min-w-0 flex-col gap-2.5">
              <span data-reveal="media" data-reveal-delay={i * 0.06} className={cn(tile, now && 'outline-2 outline-offset-2 outline-charcoal', ahead && 'opacity-55')}>
                {i === 0 && <img src={burntAerial} alt="" width={960} height={720} loading="lazy" className={img} />}
                {i === 1 && (
                  <>
                    <img src={burntAerial} alt="" width={960} height={720} loading="lazy" className={img} />
                    <img
                      src={regrownAerial}
                      alt=""
                      width={960}
                      height={720}
                      loading="lazy"
                      style={{ clipPath: `inset(0 0 0 ${burntShare}%)` }}
                      className={img}
                    />
                  </>
                )}
                {i === 2 && <img src={regrownAerial} alt="" width={960} height={720} loading="lazy" className={img} />}
                {i >= 3 && <img src={island} alt="" width={2400} height={1350} loading="lazy" className={img} />}
              </span>
              <span className={cn('type-mono', now ? 'text-charcoal' : 'text-moss')}>
                {pad2(i + 1)} · {date}
                {now && ' · Now'}
              </span>
              <span className={cn(now ? 'font-semibold' : 'font-medium')}>
                {stage.label}
                {now && <span className="sr-only">, {formatPercentFine(summary.plotPercent)} of plot {summary.plot.id} planted</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
