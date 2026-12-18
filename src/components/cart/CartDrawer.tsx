import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.ts'
import { useFocusTrap } from '../../hooks/useFocusTrap.ts'
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery.ts'
import { formatPrice } from '../../lib/catalog.ts'
import { getPlot } from '../../lib/content.ts'
import { lineName, type ResolvedLine } from '../../state/cart.ts'
import { useCart, type RemovedLine } from '../../state/cartContext.ts'
import type { ForestOrder } from '../../state/myForestStore.ts'
import { CloseIcon } from '../icons.tsx'
import { CartConfirmation, CartEmpty, CartLineItem, TreesMeter } from './CartParts.tsx'

export const CART_DRAWER_ID = 'cart-drawer'
const PLOT_ID = getPlot('SG-07')?.id ?? 'SG-07'
/** How long "Removed … Undo" stays up (paused while hovered or focused). */
const UNDO_MS = 4000
const OPEN_S = 0.35
const CLOSE_S = 0.25
const FADE_S = 0.2

/** Open/close motion. Stays mounted through the exit, then reports it is gone. */
function useDrawerMotion(isOpen: boolean, onExited: () => void) {
  const [mounted, setMounted] = useState(isOpen)
  if (isOpen && !mounted) setMounted(true)
  const overlayRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const onScreen = useRef(false)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    const overlay = overlayRef.current
    const panel = panelRef.current
    if (!mounted || !overlay || !panel) return
    // Desktop: a side panel from the right. Phone: a full-screen sheet from below. Reduced: a fade.
    const sheet = !window.matchMedia('(min-width: 48rem)').matches
    const hidden = reduced ? { opacity: 0 } : sheet ? { yPercent: 100 } : { xPercent: 100 }
    const tl = gsap.timeline()
    if (isOpen) {
      if (!onScreen.current) {
        gsap.set(panel, hidden)
        gsap.set(overlay, { opacity: 0 })
      }
      onScreen.current = true
      const d = reduced ? FADE_S : OPEN_S
      tl.to(overlay, { opacity: 1, duration: d, ease: 'power1.out' }, 0).to(
        panel,
        { opacity: 1, xPercent: 0, yPercent: 0, duration: d, ease: 'power3.out' },
        0,
      )
    } else {
      const d = reduced ? FADE_S : CLOSE_S
      tl.to(overlay, { opacity: 0, duration: d, ease: 'power1.in' }, 0)
        .to(panel, { ...hidden, duration: d, ease: 'power2.in' }, 0)
        .call(() => {
          onScreen.current = false
          setMounted(false)
          onExited()
        })
    }
    return () => void tl.kill()
  }, [isOpen, mounted, reduced, onExited])

  return { mounted, overlayRef, panelRef }
}

/** "Removed … · Undo" for a few seconds after a line goes to 0. */
function UndoToast({ removed, onUndo, onExpire }: { removed: RemovedLine; onUndo: () => void; onExpire: () => void }) {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const t = window.setTimeout(onExpire, UNDO_MS)
    return () => window.clearTimeout(t)
  }, [paused, removed, onExpire])

  return (
    <div
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false)
      }}
      className="ground-dark absolute inset-x-5 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex animate-fade-in items-center justify-between gap-3 rounded-panel bg-charcoal py-1 pr-1 pl-4 text-mist shadow-popover md:inset-x-7"
    >
      <p className="min-w-0 truncate type-small">Removed {lineName(removed.line)}</p>
      <button
        type="button"
        onClick={onUndo}
        className="h-11 shrink-0 cursor-pointer rounded-full px-4 type-small font-semibold text-lichen transition-colors duration-200 hover:bg-mist/10"
      >
        Undo
      </button>
    </div>
  )
}

/**
 * Cart drawer: a 460px side panel on desktop, a full-screen sheet on phones. Modal: focus is trapped,
 * page scroll locked, the app behind made inert. Overlay click, Esc and the close button close it.
 */
export default function CartDrawer() {
  const { lines, totals, isOpen, closeCart, remove, restore, checkout, announce } = useCart()
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLHeadingElement>(null)
  const [order, setOrder] = useState<ForestOrder | null>(null)
  const [removed, setRemoved] = useState<RemovedLine | null>(null)

  const onExited = useCallback(() => {
    setOrder(null)
    setRemoved(null)
  }, [])
  const { mounted, overlayRef, panelRef } = useDrawerMotion(isOpen, onExited)

  useBodyScrollLock(mounted)
  useFocusTrap(panelRef, isOpen && mounted, closeRef)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, closeCart])

  // Any route change (a link in the drawer, back/forward) closes it.
  const { pathname } = useLocation()
  const lastPath = useRef(pathname)
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    closeCart()
  }, [pathname, closeCart])

  useEffect(() => {
    if (order) confirmRef.current?.focus()
  }, [order])

  const onRemove = (line: ResolvedLine) => {
    const r = remove(line.slug, line.size)
    if (!r) return
    setRemoved(r)
    announce(`${lineName(line)} removed from cart. Undo is available for 4 seconds.`)
    // The line's buttons are gone; keep focus inside the dialog.
    titleRef.current?.focus()
  }
  const onUndo = () => {
    if (!removed) return
    restore(removed)
    announce(`${lineName(removed.line)} is back in your cart`)
    setRemoved(null)
    titleRef.current?.focus()
  }
  const onExpire = useCallback(() => setRemoved(null), [])

  const onCheckout = () => {
    setRemoved(null)
    const placed = checkout()
    if (placed) setOrder(placed)
  }

  if (!mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div ref={overlayRef} aria-hidden="true" onClick={closeCart} className="absolute inset-0 bg-charcoal/55" />
      <div
        ref={panelRef}
        id={CART_DRAWER_ID}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent
        className="absolute inset-0 flex flex-col short:overflow-y-auto short:overscroll-contain bg-mist pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-charcoal md:left-auto md:w-115 md:border-l md:border-hairline md:pl-0"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-5 md:px-7 md:py-6">
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className="font-display text-[2rem] leading-none font-normal outline-none">
            Cart{' '}
            <span className="type-mono align-middle tracking-normal">
              ({totals.itemCount})<span className="sr-only"> {totals.itemCount === 1 ? 'item' : 'items'}</span>
            </span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-ash transition-colors duration-200 hover:border-charcoal"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        {/* Phones on their side: the panel scrolls as one, so the summary never squeezes the items. */}
        <div className="relative flex min-h-0 flex-1 flex-col short:min-h-fit short:flex-none">
          {removed && !order && <UndoToast removed={removed} onUndo={onUndo} onExpire={onExpire} />}
          {order ? (
            <CartConfirmation order={order} headingRef={confirmRef} onNavigate={closeCart} onClose={closeCart} />
          ) : lines.length === 0 ? (
            <CartEmpty onNavigate={closeCart} />
          ) : (
            <ul data-lenis-prevent className="flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-6 pb-20 md:px-7 short:overflow-visible">
              {lines.map((line) => (
                <CartLineItem key={`${line.slug}|${line.size}`} line={line} onRemove={onRemove} onNavigate={closeCart} />
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && !order && (
          <div className="flex shrink-0 flex-col gap-4 border-t border-hairline px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-7 md:pt-6 md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <TreesMeter trees={totals.trees} groundM2={totals.groundM2} plot={PLOT_ID} />
            <dl className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <dt className="text-[0.9375rem]">Subtotal</dt>
                <dd className="font-display text-2xl leading-none">{formatPrice(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between type-small text-soot">
                <dt>Delivery</dt>
                <dd>Calculated at checkout</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={onCheckout}
              className="h-14 w-full cursor-pointer rounded-full bg-charcoal px-6 font-semibold whitespace-nowrap text-mist transition-colors duration-200 ease-out hover:bg-soot active:translate-y-px motion-reduce:active:translate-y-0"
            >
              Checkout · demo, no payment
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
