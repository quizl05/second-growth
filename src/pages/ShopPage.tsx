import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import Line from '../components/Line.tsx'
import Container from '../components/Container.tsx'
import PillButton from '../components/PillButton.tsx'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery.ts'
import { filterPlants, filtersToParams, hasActiveFilters, parseFilters, type CatalogFilters } from '../lib/catalog.ts'
import { getPlot, plants, plotProgress } from '../lib/content.ts'
import { rememberShopQuery } from '../lib/shopQuery.ts'
import CatalogFilterBar from '../sections/catalog/CatalogFilterBar.tsx'
import { FeaturedCard, PlantTreeCard, ProductCard } from '../sections/catalog/CatalogCards.tsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'

gsap.registerPlugin(Flip)

const plot = getPlot('SG-07')!
const plotPercent = Math.round(plotProgress(plot) * 100)

/** Cards in the first visible row load eagerly; the rest wait for scroll. */
const EAGER_CARDS = 2

/**
 * Animates the grid between filter results with GSAP Flip.
 *
 * The visible result lags the URL by one render: when the query changes, a layout effect records
 * where every card is (old DOM, before paint), then swaps in the new result; a second layout effect
 * flips the cards from the recorded positions. Works for clicks and back/forward alike.
 * Reduced motion skips the recording, so the swap is instant.
 */
function useFlipResults(queryKey: string, reduced: boolean) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [shownKey, setShownKey] = useState(queryKey)
  const pending = useRef<Flip.FlipState | null>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)

  useLayoutEffect(() => {
    if (queryKey === shownKey) return
    const grid = gridRef.current
    if (grid && !reduced) {
      pending.current = Flip.getState(grid.querySelectorAll('[data-flip-id]'))
    }
    // Finish any flip still running, so the new layout is measured clean.
    timeline.current?.progress(1).kill()
    timeline.current = null
    setShownKey(queryKey)
  }, [queryKey, shownKey, reduced])

  useLayoutEffect(() => {
    const state = pending.current
    const grid = gridRef.current
    pending.current = null
    if (!state || !grid) return
    timeline.current = Flip.from(state, {
      targets: grid.querySelectorAll('[data-flip-id]'),
      // Whole change ≤ ~0.5s: moves 0.4s; entering cards 0.1 delay + 0.3 fade + 0.08 stagger in total
      // (amount, not per-card, so the cap holds however many cards enter).
      duration: 0.4,
      ease: 'power3.inOut',
      // Transforms only: size changes (the dark card's row height) scale instead of tweening width/height.
      scale: true,
      simple: true,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.3, delay: 0.1, ease: 'power2.out', stagger: { amount: 0.08 } },
        ),
    })
  }, [shownKey])

  useEffect(() => () => void timeline.current?.kill(), [])

  return { gridRef, shownKey }
}

export default function ShopPage() {
  useDocumentTitle('Shop')
  const [params, setParams] = useSearchParams()
  const reduced = usePrefersReducedMotion()
  const allRef = useRef<HTMLButtonElement>(null)

  const filters = useMemo(() => parseFilters(params), [params])
  const queryKey = filtersToParams(filters).toString()
  const { gridRef, shownKey } = useFlipResults(queryKey, reduced)

  // The plant page's "SHOP" breadcrumb returns to this exact filtered view.
  useEffect(() => rememberShopQuery(queryKey), [queryKey])

  const shown = useMemo(() => filterPlants(parseFilters(new URLSearchParams(shownKey))), [shownKey])
  const featured = shown.find((p) => p.featured)
  const rest = shown.filter((p) => !p.featured)

  // Push a history entry per change, so back/forward walks through filter states.
  const setFilters = (next: CatalogFilters) => setParams(filtersToParams(next), { preventScrollReset: true })

  const clearFilters = () => {
    setParams(new URLSearchParams(), { preventScrollReset: true })
    allRef.current?.focus()
  }

  return (
    <Container className="pb-20 md:pb-24">
      <section
        aria-labelledby="shop-title"
        className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6 pt-10 pb-8 md:pt-[4.5rem] md:pb-10"
      >
        <h1 id="shop-title" data-reveal="lines" className="min-w-0 flex-[1_1_32rem] type-display-l">
          <Line>Plants that</Line>{' '}
          <Line className="type-italic-line text-moss">pay it forward.</Line>
        </h1>
        <div className="flex w-full flex-col gap-4 md:w-auto md:max-w-[23.75rem] md:flex-[0_1_23.75rem]">
          <p className="type-body text-soot">
            Houseplants for you, bare-root saplings for plot {plot.id}. Each order funds replanting, shown on
            every card in square metres.
          </p>
          <dl className="grid grid-cols-2 border-t border-charcoal">
            <div className="py-3">
              <dt className="type-mono text-moss">This week</dt>
              <dd className="mt-1 font-mono text-[1.375rem] leading-tight">412 m²</dd>
            </div>
            <div className="py-3">
              <dt className="type-mono text-moss">Plot {plot.id}</dt>
              <dd className="mt-1 font-mono text-[1.375rem] leading-tight">{plotPercent}% planted</dd>
            </div>
          </dl>
        </div>
      </section>

      <CatalogFilterBar filters={filters} onChange={setFilters} allRef={allRef} />

      <p className="sr-only" aria-live="polite">
        {shown.length === plants.length
          ? `Showing all ${plants.length} plants`
          : `Showing ${shown.length} of ${plants.length} plants`}
      </p>

      <div
        ref={gridRef}
        data-reveal="group"
        className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-6 xl:grid-cols-4"
      >
        {featured && <FeaturedCard plant={featured} />}
        {rest.map((plant, i) => (
          <ProductCard key={plant.slug} plant={plant} eager={i < EAGER_CARDS} />
        ))}
        {shown.length === 0 && (
          <div
            data-flip-id="empty"
            className="col-span-full flex flex-col items-start justify-center gap-4 rounded-card border border-hairline p-6 md:col-span-2 md:p-8 xl:col-span-3"
          >
            <h2 className="type-h2">
              Nothing grows here{' '}
              <span className="type-italic-line text-moss">with those filters.</span>
            </h2>
            <p className="max-w-md type-body text-pretty text-soot">
              Try another size or light, or clear the filters to see all {plants.length} plants.
            </p>
            {hasActiveFilters(filters) && (
              <PillButton variant="dark" onClick={clearFilters}>
                Clear filters
              </PillButton>
            )}
          </div>
        )}
        <PlantTreeCard />
      </div>
    </Container>
  )
}
