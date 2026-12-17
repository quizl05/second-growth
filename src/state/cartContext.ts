import { createContext, useContext } from 'react'
import type { PlantSlug } from '../lib/types.ts'
import type { CartLine, CartTotals, ResolvedLine } from './cart.ts'
import type { ForestOrder } from './myForestStore.ts'

export interface RemovedLine {
  line: CartLine
  index: number
}

export interface CartContextValue {
  lines: ResolvedLine[]
  totals: CartTotals
  /** Increments on every successful add (the header badge pops on change). */
  addCount: number
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  /** Adds one of a size and announces it. Returns false when that line is already at the limit. */
  add: (slug: PlantSlug, size: string) => boolean
  /** Below 1 removes the line. */
  setQty: (slug: PlantSlug, size: string, qty: number) => void
  /** Removes a line and returns what undo needs. */
  remove: (slug: PlantSlug, size: string) => RemovedLine | null
  restore: (removed: RemovedLine) => void
  /** Demo checkout: records the trees in My forest, clears the cart. No payment. */
  checkout: () => ForestOrder | null
  /** Polite screen-reader message (lives outside the app root, so it still speaks while a dialog is open). */
  announce: (message: string) => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart(): CartContextValue {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used inside <CartProvider>')
  return value
}
