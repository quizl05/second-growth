import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  CART_STORAGE_KEY,
  MAX_QTY,
  cartReducer,
  cartTotals,
  lineName,
  loadCart,
  resolveLine,
  sameLine,
  saveCart,
  sanitizeLines,
  type ResolvedLine,
} from './cart.ts'
import { CartContext, type CartContextValue, type RemovedLine } from './cartContext.ts'
import { recordForestOrder } from './myForestStore.ts'
import { getPlot } from '../lib/content.ts'
import type { PlantSlug } from '../lib/types.ts'

const PLOT_ID = getPlot('SG-07')?.id ?? 'SG-07'

/** Cart state for the whole app: lines in localStorage, the drawer's open state, announcements. */
export default function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, undefined, loadCart)
  const [isOpen, setOpen] = useState(false)
  const [addCount, setAddCount] = useState(0)
  const [message, setMessage] = useState('')
  // Latest lines for callbacks (kept stable so consumers don't re-render on every change).
  const linesRef = useRef(lines)
  useLayoutEffect(() => {
    linesRef.current = lines
  }, [lines])

  // Persist; and follow other tabs (the storage event never fires in the tab that wrote).
  useEffect(() => saveCart(lines), [lines])
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_STORAGE_KEY) return
      try {
        dispatch({ type: 'replace', lines: e.newValue ? sanitizeLines(JSON.parse(e.newValue)) : [] })
      } catch {
        dispatch({ type: 'replace', lines: [] })
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Clear first, then set, so the same message twice in a row is still read out.
  const announceTimer = useRef<number | undefined>(undefined)
  const announce = useCallback((text: string) => {
    window.clearTimeout(announceTimer.current)
    setMessage('')
    announceTimer.current = window.setTimeout(() => setMessage(text), 60)
  }, [])
  useEffect(() => () => window.clearTimeout(announceTimer.current), [])

  const add = useCallback(
    (slug: PlantSlug, size: string) => {
      const existing = linesRef.current.find((l) => sameLine(l, { slug, size }))
      const name = lineName({ slug, size })
      if (existing && existing.qty >= MAX_QTY) {
        announce(`${name} is already in your cart ${MAX_QTY} times, the most per item`)
        return false
      }
      dispatch({ type: 'add', slug, size })
      setAddCount((n) => n + 1)
      announce(`${name} added to cart`)
      return true
    },
    [announce],
  )

  const setQty = useCallback((slug: PlantSlug, size: string, qty: number) => {
    dispatch({ type: 'setQty', slug, size, qty })
  }, [])

  const remove = useCallback((slug: PlantSlug, size: string): RemovedLine | null => {
    const index = linesRef.current.findIndex((l) => sameLine(l, { slug, size }))
    if (index < 0) return null
    const removed = { line: linesRef.current[index], index }
    dispatch({ type: 'remove', slug, size })
    return removed
  }, [])

  const restore = useCallback((removed: RemovedLine) => dispatch({ type: 'restore', ...removed }), [])

  const resolved = useMemo(() => lines.map(resolveLine).filter((l): l is ResolvedLine => l !== null), [lines])
  const totals = useMemo(() => cartTotals(resolved), [resolved])

  const checkout = useCallback(() => {
    const current = linesRef.current.map(resolveLine).filter((l): l is ResolvedLine => l !== null)
    if (current.length === 0) return null
    const t = cartTotals(current)
    const order = recordForestOrder({
      source: 'cart',
      plot: PLOT_ID,
      trees: t.trees,
      m2: t.groundM2,
      lines: current.map(({ slug, size, qty }) => ({ slug, size, qty })),
    })
    dispatch({ type: 'clear' })
    return order
  }, [])

  const openCart = useCallback(() => setOpen(true), [])
  const closeCart = useCallback(() => setOpen(false), [])

  const value = useMemo<CartContextValue>(
    () => ({ lines: resolved, totals, addCount, isOpen, openCart, closeCart, add, setQty, remove, restore, checkout, announce }),
    [resolved, totals, addCount, isOpen, openCart, closeCart, add, setQty, remove, restore, checkout, announce],
  )

  return (
    <CartContext.Provider value={value}>
      {children}
      {createPortal(
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {message}
        </div>,
        document.body,
      )}
    </CartContext.Provider>
  )
}
