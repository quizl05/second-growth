import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightIcon, CheckIcon } from '../../components/icons.tsx'
import { useAddedFlash } from '../../hooks/useAddedFlash.ts'
import { formatPrice, middleSizeIndex, replantedM2, sizeUnitLabel } from '../../lib/catalog.ts'
import { cn } from '../../lib/cn.ts'
import Line from '../../components/Line.tsx'
import { categories, getPlot } from '../../lib/content.ts'
import { shopHref } from '../../lib/shopQuery.ts'
import type { CareReading, Plant } from '../../lib/types.ts'
import { useCart } from '../../state/cartContext.ts'
import plotThumb from '../../assets/images/plots/plot-sg07-regrown-thumb.webp'

const plot = getPlot('SG-07')!
const CARE_ROWS = [
  ['light', 'Light'],
  ['water', 'Water'],
  ['humidity', 'Humidity'],
] as const
const LEVELS = 5

/** Five-step bar, lichen up to the level. The text alternative says the level in words. */
function CareBars({ label, reading }: { label: string; reading: CareReading }) {
  const [level] = reading
  return (
    <span role="img" aria-label={`${label}: ${level} of ${LEVELS}`} className="flex shrink-0 gap-[3px]">
      {Array.from({ length: LEVELS }, (_, i) => (
        <span key={i} className={cn('h-1.5 w-3.5', i < level ? 'bg-lichen' : 'bg-moss')} />
      ))}
    </span>
  )
}

/**
 * Right column of the plant page. Remounted per plant (keyed by slug), so the size choice resets to the
 * middle size whenever the plant changes.
 */
export default function PlantDetails({ plant, className }: { plant: Plant; className?: string }) {
  const [sizeIndex, setSizeIndex] = useState(() => middleSizeIndex(plant))
  const size = plant.sizes[sizeIndex]
  const [first, second] = plant.name
  const category = categories.find((c) => c.id === plant.category)?.label ?? ''
  const careTitleId = useId()
  const m2 = replantedM2(size)
  const { add } = useCart()
  const [added, flash] = useAddedFlash()

  return (
    <div className={cn('flex min-w-0 animate-fade-in flex-col gap-6', className)}>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap gap-x-2 type-mono text-moss">
          <li>
            <Link to={shopHref()} className="tap-target underline-offset-4 transition-colors duration-200 hover:text-charcoal hover:underline">
              Shop
            </Link>
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true">/</span>
            {category}
          </li>
          <li className="flex gap-2" aria-current="page">
            <span aria-hidden="true">/</span>
            No. {plant.no}
          </li>
        </ol>
      </nav>

      <h1 data-reveal="lines" className="type-display-m">
        <Line>{first}</Line>{' '}
        <Line className="type-italic-line">{second}</Line>
      </h1>

      <p className="type-body text-soot">{plant.blurb}</p>

      <fieldset role="radiogroup" className="min-w-0">
        <legend className="mb-2.5 type-mono text-moss">Size</legend>
        <div className="grid grid-cols-3 gap-2">
          {plant.sizes.map((s, i) => (
            <label
              key={s.label}
              className={cn(
                'flex min-w-0 cursor-pointer flex-col gap-1 rounded-panel border border-ash p-3 transition-[border-color,background-color] duration-200 ease-out',
                'hover:border-charcoal has-checked:border-charcoal has-checked:bg-white has-checked:ring-1 has-checked:ring-charcoal has-checked:ring-inset',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-charcoal',
              )}
            >
              <input
                type="radio"
                name={`size-${plant.slug}`}
                value={s.label}
                checked={i === sizeIndex}
                onChange={() => setSizeIndex(i)}
                className="sr-only"
              />
              {/* Stacked, so the price and tree count never wrap inside a narrow button (phones, 1024). */}
              <span className="type-small font-medium">{s.label}</span>
              <span className="type-mono whitespace-nowrap normal-case text-olive">
                {formatPrice(s.price)}
                <span className="sr-only">, </span>
                <span className="block text-moss">{sizeUnitLabel(s)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={() => add(plant.slug, size.label) && flash()}
        className="flex h-14 w-full cursor-pointer items-center justify-between rounded-full bg-charcoal px-6 font-semibold text-mist transition-colors duration-200 ease-out hover:bg-soot active:translate-y-px motion-reduce:active:translate-y-0"
      >
        {added ? (
          <span className="inline-flex items-center gap-2">
            Added <CheckIcon className="size-4" />
          </span>
        ) : (
          <span>Add to cart</span>
        )}
        <span className="font-display text-[1.375rem] font-normal">{formatPrice(size.price)}</span>
      </button>

      <section aria-labelledby={careTitleId} data-reveal="fade" data-reveal-delay="0.2" className="rounded-card bg-olive px-5 py-5 text-ash-light md:px-6">
        <div className="mb-2 flex justify-between gap-4 type-mono text-lichen">
          <h2 id={careTitleId} className="font-normal">
            Care readout
          </h2>
          <span>No. {plant.no}</span>
        </div>
        <dl>
          {CARE_ROWS.map(([key, label]) => (
            <div key={key} className="flex items-center gap-3 border-t border-hairline-dark py-3">
              <dt className="w-20 shrink-0 type-mono text-on-dark-muted md:w-24">{label}</dt>
              <dd className="min-w-0 flex-1 type-mono normal-case">{plant.care[key][1]}</dd>
              <dd>
                <CareBars label={label} reading={plant.care[key]} />
              </dd>
            </div>
          ))}
          <div className="flex items-center gap-3 border-t border-hairline-dark pt-3">
            <dt className="w-20 shrink-0 type-mono text-on-dark-muted md:w-24">{plant.extra[0]}</dt>
            <dd className="min-w-0 flex-1 type-mono normal-case">{plant.extra[1]}</dd>
          </div>
        </dl>
      </section>

      <Link to="/my-forest" className="group/plot flex items-center gap-4 border-t border-charcoal pt-5">
        <img src={plotThumb} alt="" width={192} height={144} className="h-18 w-24 shrink-0 rounded-panel object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[1.375rem] leading-tight">
            This order replants <em className="italic">{m2} m²</em>
          </span>
          <span className="mt-1 block type-mono normal-case text-moss">
            PLOT {plot.id} · {size.trees != null ? sizeUnitLabel(size) : 'GROUND COVER'}
          </span>
        </span>
        <ArrowRightIcon className="size-5 shrink-0 transition-transform duration-200 ease-out group-hover/plot:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/plot:translate-x-0" />
      </Link>
    </div>
  )
}
