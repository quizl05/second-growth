import type { Ref } from 'react'
import { Link } from 'react-router-dom'
import PillButton from '../PillButton.tsx'
import { formatPrice } from '../../lib/catalog.ts'
import { featuredCardBg, plantImages } from '../../lib/images.ts'
import { MAX_QTY, lineName, type ResolvedLine } from '../../state/cart.ts'
import { useCart } from '../../state/cartContext.ts'
import type { ForestOrder } from '../../state/myForestStore.ts'
import burntPlot from '../../assets/images/plots/plot-sg07-burnt-card.webp'

/** Trees shown as glyphs in the meter before it switches to "+N". */
const GLYPH_CAP = 10

const stepperButton =
  'inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-ash bg-transparent text-lg leading-none ' +
  'transition-[border-color,background-color] duration-200 ease-out hover:border-charcoal active:translate-y-px motion-reduce:active:translate-y-0 ' +
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:border-ash'

/** "30 CM · 2 TREES" / "25 CM · 2 m²" (already in label case; render with normal-case). */
function lineReadout(line: ResolvedLine): string {
  const unit = line.trees > 0 ? `${line.trees} ${line.trees === 1 ? 'TREE' : 'TREES'}` : `${line.m2} m²`
  return `${line.size.toUpperCase()} · ${unit}`
}

/** Studio shot on sage; the monstera is a cutout, so it stands on the moss backdrop like its catalog card. */
function LineThumb({ line }: { line: ResolvedLine }) {
  const src = plantImages(line.plant).studio
  if (line.plant.featured) {
    return (
      <div
        className="relative h-30 w-24 shrink-0 overflow-hidden rounded-panel bg-fern bg-cover bg-center"
        style={{ backgroundImage: `url(${featuredCardBg})` }}
      >
        <img
          src={src}
          alt=""
          width={1600}
          height={900}
          decoding="async"
          className="absolute bottom-0 left-1/2 h-[104%] w-auto max-w-none -translate-x-1/2"
        />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt=""
      width={1200}
      height={1500}
      decoding="async"
      className="h-30 w-24 shrink-0 rounded-panel bg-sage object-cover"
    />
  )
}

interface CartLineItemProps {
  line: ResolvedLine
  /** The line went to 0: parent removes it and offers undo. */
  onRemove: (line: ResolvedLine) => void
  onNavigate: () => void
}

export function CartLineItem({ line, onRemove, onNavigate }: CartLineItemProps) {
  const { setQty, announce } = useCart()
  const name = lineName(line)
  const atMax = line.qty >= MAX_QTY

  const decrease = () => {
    if (line.qty <= 1) {
      onRemove(line)
      return
    }
    setQty(line.slug, line.size, line.qty - 1)
    announce(`${name}, quantity ${line.qty - 1}`)
  }
  const increase = () => {
    if (atMax) {
      announce(`${name}: ${MAX_QTY} is the most per item`)
      return
    }
    setQty(line.slug, line.size, line.qty + 1)
    announce(`${name}, quantity ${line.qty + 1}`)
  }

  return (
    <li className="flex gap-4 border-t border-hairline pt-5 first:border-t-0 first:pt-0">
      <LineThumb line={line} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 font-display text-[1.375rem] leading-tight font-normal">
            <Link
              to={`/shop/${line.slug}`}
              onClick={onNavigate}
              className="transition-colors duration-200 hover:text-moss"
            >
              {line.plant.name.join(' ')}
            </Link>
          </h3>
          <p className="shrink-0 font-display text-xl leading-tight">
            <span className="sr-only">Line total </span>
            {formatPrice(line.total)}
          </p>
        </div>
        <p className="type-mono normal-case text-moss">{lineReadout(line)}</p>
        <div className="mt-auto flex items-center gap-1 pt-2" role="group" aria-label={`Quantity of ${name}`}>
          <button
            type="button"
            onClick={decrease}
            aria-label={line.qty <= 1 ? `Remove ${name}` : `Decrease ${name}`}
            className={stepperButton}
          >
            <span aria-hidden="true">−</span>
          </button>
          <span className="w-8 text-center tabular-nums" aria-label={`Quantity ${line.qty}`}>
            {line.qty}
          </span>
          <button
            type="button"
            onClick={increase}
            aria-label={`Increase ${name}`}
            aria-disabled={atMax || undefined}
            className={stepperButton}
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
    </li>
  )
}

function TreeGlyph({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width={compact ? 12 : 18}
      height={compact ? 19 : 28}
      viewBox="0 0 18 28"
      className="shrink-0 fill-lichen"
    >
      <path d="M9 1L2 13h4L1 21h16l-5-8h4z M8 21h2v6H8z" />
    </svg>
  )
}

/** Olive meter: what this cart plants on SG-07, one glyph per tree up to the cap. */
export function TreesMeter({ trees, groundM2, plot }: { trees: number; groundM2: number; plot: string }) {
  const glyphs = Math.min(trees, GLYPH_CAP)
  const more = trees - glyphs
  const compact = glyphs > 5
  const main = trees > 0 ? `${trees} ${trees === 1 ? 'TREE' : 'TREES'}` : `${groundM2} m² GROUND COVER`
  return (
    <div className="flex items-center justify-between gap-3 rounded-card bg-olive px-4.5 py-4 text-ash-light">
      <p className="min-w-0 type-mono">
        This cart plants
        <span className="mt-0.5 block text-lg leading-snug normal-case text-lichen">
          {main} · <span className="whitespace-nowrap">{plot}</span>
        </span>
        {trees > 0 && groundM2 > 0 && (
          <span className="mt-0.5 block normal-case text-on-dark-muted">+ {groundM2} m² GROUND COVER</span>
        )}
      </p>
      {trees > 0 && (
        // Up to 5: full-size glyphs in a row (as in the frame). Beyond: smaller glyphs, rows of five.
        <span aria-hidden="true" className="flex shrink-0 items-center gap-2">
          <span className={compact ? 'grid grid-cols-5 gap-x-1 gap-y-0.5' : 'flex gap-1'}>
            {Array.from({ length: glyphs }, (_, i) => (
              <TreeGlyph key={i} compact={compact} />
            ))}
          </span>
          {more > 0 && <span className="type-mono text-lichen">+{more}</span>}
        </span>
      )}
    </div>
  )
}

/** Empty cart, from the frame: the plot still burnt. */
export function CartEmpty({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-5 px-5 py-10 md:px-7">
      <img
        src={burntPlot}
        alt="Plot SG-07 from above, still burnt"
        width={800}
        height={500}
        decoding="async"
        className="aspect-16/10 w-full rounded-card bg-soot object-cover"
      />
      <p className="font-display text-[2rem] leading-[1.1] font-normal">
        Nothing in here,{' '}
        <span className="type-italic-line">and the slope is still bare.</span>
      </p>
      <p className="type-body text-soot">Pick a plant for your room, or plant a sapling directly for €4.</p>
      <div className="flex gap-2">
        <PillButton to="/shop" variant="dark" size="lg" onClick={onNavigate} className="flex-1">
          Browse plants
        </PillButton>
        <PillButton to="/plant" variant="outline" size="lg" onClick={onNavigate} className="flex-1">
          Plant a tree
        </PillButton>
      </div>
    </div>
  )
}

function impactSentence(order: ForestOrder): string {
  const trees = `${order.trees} ${order.trees === 1 ? 'tree' : 'trees'}`
  const ground = `${order.m2} m² of ground cover`
  if (order.trees > 0 && order.m2 > 0) return `${trees} and ${ground} go to ${order.plot}.`
  if (order.trees > 0) return `${trees} ${order.trees === 1 ? 'goes' : 'go'} to ${order.plot}.`
  return `${ground} goes to ${order.plot}.`
}

interface CartConfirmationProps {
  order: ForestOrder
  headingRef: Ref<HTMLHeadingElement>
  onNavigate: () => void
  onClose: () => void
}

/** Shown after the demo checkout. Nothing was paid; the trees are recorded for My forest. */
export function CartConfirmation({ order, headingRef, onNavigate, onClose }: CartConfirmationProps) {
  return (
    <div className="flex flex-1 animate-fade-in flex-col justify-center gap-5 px-5 py-10 md:px-7">
      <p className="type-mono text-moss">Order {order.id}</p>
      <h3 ref={headingRef} tabIndex={-1} className="font-display text-[2rem] leading-[1.1] font-normal outline-none">
        Order placed — demo.{' '}
        <span className="type-italic-line">{impactSentence(order)}</span>
      </h3>
      <p className="type-body text-soot">
        No payment was taken. The order is saved in this browser, and the trees are waiting on your plot.
      </p>
      <div className="flex gap-2">
        <PillButton to="/my-forest" variant="dark" size="lg" arrow onClick={onNavigate} className="flex-1">
          See my forest
        </PillButton>
        <PillButton variant="outline" size="lg" onClick={onClose} className="flex-1">
          Keep browsing
        </PillButton>
      </div>
    </div>
  )
}
