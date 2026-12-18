import { Link } from 'react-router-dom'
import PillButton from '../../components/PillButton.tsx'
import { ArrowRightIcon, CheckIcon } from '../../components/icons.tsx'
import { useAddedFlash } from '../../hooks/useAddedFlash.ts'
import { CATEGORY_SINGULAR, defaultSize, formatPrice, impactLabel } from '../../lib/catalog.ts'
import { pricePerTree } from '../../lib/content.ts'
import { featuredCardBg, plantImageSets } from '../../lib/images.ts'
import type { Plant } from '../../lib/types.ts'
import { useCart } from '../../state/cartContext.ts'

const plantHref = (plant: Plant) => `/shop/${plant.slug}`
const plantName = (plant: Plant) => plant.name.join(' ')

/**
 * Product card: 4:5 studio shot on sage, name, mono card line, price of the default size, add to cart.
 * The image and the name go to the same page; only the name link is in the tab order.
 */
export function ProductCard({ plant, eager = false }: { plant: Plant; eager?: boolean }) {
  const size = defaultSize(plant)
  const name = plantName(plant)
  const { add } = useCart()
  const [added, flash] = useAddedFlash()
  return (
    <article data-flip-id={plant.slug} data-reveal-item="" className="group/card flex min-w-0 flex-col gap-3.5">
      <Link to={plantHref(plant)} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-card bg-sage">
        <img
          src={plantImageSets(plant).studio.src}
          srcSet={plantImageSets(plant).studio.srcSet}
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
          alt=""
          width={plantImageSets(plant).studio.width}
          height={plantImageSets(plant).studio.height}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="block aspect-4/5 w-full object-cover transition-transform duration-500 ease-out group-has-[a:hover]/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-has-[a:hover]/card:scale-100"
        />
      </Link>
      {/* Narrow two-column grid: price drops under the card line instead of squeezing the name. */}
      <div className="flex flex-col gap-1.5 md:flex-row md:items-start md:justify-between md:gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[1.375rem] leading-tight font-normal md:text-2xl">
            <Link to={plantHref(plant)} className="tap-target transition-colors duration-200 hover:text-moss">
              {name}
            </Link>
          </h2>
          <p className="mt-1 type-mono normal-case text-moss">{plant.card}</p>
        </div>
        <p className="shrink-0 font-display text-[1.375rem] leading-tight">
          <span className="sr-only">Price </span>
          {formatPrice(size.price)}
        </p>
      </div>
      {/* Adds the card's size (the one the card line and price describe). */}
      <button
        type="button"
        onClick={() => add(plant.slug, size.label) && flash()}
        className="mt-auto inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-charcoal bg-transparent type-small font-medium transition-[background-color,color] duration-200 ease-out hover:bg-charcoal hover:text-mist active:translate-y-px motion-reduce:active:translate-y-0"
      >
        {added ? (
          <>
            Added<span className="sr-only">: {name}, {size.label}</span> <CheckIcon className="size-3.5" />
          </>
        ) : (
          <>
            Add to cart<span className="sr-only">: {name}, {size.label}</span>
          </>
        )}
      </button>
    </article>
  )
}

/** Featured 2 × 2 olive card: the monstera cutout standing on the moss backdrop. */
export function FeaturedCard({ plant }: { plant: Plant }) {
  const size = defaultSize(plant)
  const [first, second] = plant.name
  return (
    <article
      data-flip-id={plant.slug}
      data-reveal-item=""
      className="ground-dark group/card col-span-2 flex min-w-0 flex-col overflow-hidden rounded-card bg-olive text-mist md:row-span-2"
    >
      <div
        className="relative min-h-96 flex-1 overflow-hidden bg-fern bg-cover bg-center md:min-h-120"
        style={{ backgroundImage: `url(${featuredCardBg})` }}
      >
        <img
          src={plantImageSets(plant).studio.src}
          srcSet={plantImageSets(plant).studio.srcSet}
          sizes="(min-width: 768px) 50vw, 100vw"
          alt={`${plantName(plant)} in a terracotta pot`}
          width={plantImageSets(plant).studio.width}
          height={plantImageSets(plant).studio.height}
          decoding="async"
          className="absolute bottom-0 left-1/2 h-[104%] w-auto max-w-none -translate-x-1/2 origin-bottom object-contain transition-transform duration-700 ease-out group-has-[a:hover]/card:scale-[1.02] motion-reduce:transition-none motion-reduce:group-has-[a:hover]/card:scale-100"
        />
        <span className="absolute top-5 left-5 rounded-xs bg-lichen px-2.5 py-1 type-mono normal-case text-fern">
          {impactLabel(size)}
        </span>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-5 p-5 md:p-6">
        <div className="min-w-0">
          <p className="type-mono text-on-dark-muted">
            No. {plant.no} · {CATEGORY_SINGULAR[plant.category]}
          </p>
          <h2 className="mt-1.5 mb-1.5 type-h2">
            {first}{' '}
            <span className="type-italic-line">{second}</span>
          </h2>
          <p className="type-small text-haze">{plant.card}</p>
        </div>
        {/* Own row on phones (price left, button right); stacked on the right from sm up. */}
        <div className="flex basis-full items-center justify-between gap-2.5 sm:basis-auto sm:flex-col sm:items-end">
          <p className="font-display text-[1.75rem] leading-none md:text-[2rem]">
            <span className="sr-only">Price </span>
            {formatPrice(size.price)}
          </p>
          <PillButton variant="lichen" to={plantHref(plant)} arrow>
            View plant<span className="sr-only">: {plantName(plant)}</span>
          </PillButton>
        </div>
      </div>
    </article>
  )
}

/** Dark card, always last: no plant, just a sapling on the slope. */
export function PlantTreeCard() {
  return (
    <Link
      data-flip-id="plant-a-tree"
      data-reveal-item=""
      to="/plant"
      className="group/tree flex min-h-80 min-w-0 flex-col justify-between gap-8 rounded-card bg-charcoal p-5 text-mist md:min-h-105 md:p-6"
    >
      <span className="type-mono text-ember">No plant needed</span>
      <span className="font-display text-[1.75rem] leading-[1.1] font-normal md:text-[2.125rem]">
        Just plant a tree{' '}
        <span className="type-italic-line text-lichen">on the slope.</span>
      </span>
      <span className="flex items-center justify-between border-t border-hairline-dark pt-4 type-small font-medium">
        From {formatPrice(pricePerTree)}
        <ArrowRightIcon className="size-4 transition-transform duration-200 ease-out group-hover/tree:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/tree:translate-x-0" />
      </span>
    </Link>
  )
}
