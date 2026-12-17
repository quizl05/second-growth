import { getPlant } from '../lib/content.ts'
import type { Plant, PlantSize, PlantSlug } from '../lib/types.ts'

/*
  Cart model. A line is one plant in one size; quantities are 1–20.
  Persisted in localStorage under a versioned key: a shape change bumps the version and old data is ignored.
*/

export const CART_STORAGE_KEY = 'sg:cart:v1'
export const MIN_QTY = 1
export const MAX_QTY = 20

export interface CartLine {
  slug: PlantSlug
  /** The size label from plants.json, e.g. "30 cm" or "3-pack". */
  size: string
  qty: number
}

/** A line joined with its catalog data. */
export interface ResolvedLine extends CartLine {
  plant: Plant
  sizeData: PlantSize
  /** price × qty */
  total: number
  /** trees × qty (0 for ground cover) */
  trees: number
  /** m² × qty (0 for trees) */
  m2: number
}

export type CartAction =
  | { type: 'add'; slug: PlantSlug; size: string }
  | { type: 'setQty'; slug: PlantSlug; size: string; qty: number }
  | { type: 'remove'; slug: PlantSlug; size: string }
  | { type: 'restore'; line: CartLine; index: number }
  | { type: 'replace'; lines: CartLine[] }
  | { type: 'clear' }

export const sameLine = (a: Pick<CartLine, 'slug' | 'size'>, b: Pick<CartLine, 'slug' | 'size'>) =>
  a.slug === b.slug && a.size === b.size

const clampQty = (qty: number) => Math.min(MAX_QTY, Math.max(MIN_QTY, Math.round(qty)))

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case 'add': {
      const existing = lines.find((l) => sameLine(l, action))
      if (!existing) return [...lines, { slug: action.slug, size: action.size, qty: 1 }]
      if (existing.qty >= MAX_QTY) return lines
      return lines.map((l) => (l === existing ? { ...l, qty: l.qty + 1 } : l))
    }
    case 'setQty':
      if (action.qty < MIN_QTY) return lines.filter((l) => !sameLine(l, action))
      return lines.map((l) => (sameLine(l, action) ? { ...l, qty: clampQty(action.qty) } : l))
    case 'remove':
      return lines.filter((l) => !sameLine(l, action))
    case 'restore': {
      if (lines.some((l) => sameLine(l, action.line))) return lines
      const next = [...lines]
      next.splice(Math.min(action.index, next.length), 0, action.line)
      return next
    }
    case 'replace':
      return action.lines
    case 'clear':
      return []
  }
}

/** Keep only lines that still match the catalog; clamp quantities; merge duplicates. */
export function sanitizeLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return []
  const out: CartLine[] = []
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue
    const { slug, size, qty } = item as Record<string, unknown>
    if (typeof slug !== 'string' || typeof size !== 'string' || typeof qty !== 'number' || !Number.isFinite(qty)) continue
    const plant = getPlant(slug)
    if (!plant || !plant.sizes.some((s) => s.label === size) || qty < MIN_QTY) continue
    const existing = out.find((l) => l.slug === plant.slug && l.size === size)
    if (existing) existing.qty = clampQty(existing.qty + qty)
    else out.push({ slug: plant.slug, size, qty: clampQty(qty) })
  }
  return out
}

export function loadCart(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    return raw ? sanitizeLines(JSON.parse(raw)) : []
  } catch {
    return []
  }
}

export function saveCart(lines: CartLine[]): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines))
  } catch {
    // Private mode or full storage: the cart still works for this page view.
  }
}

export function resolveLine(line: CartLine): ResolvedLine | null {
  const plant = getPlant(line.slug)
  const sizeData = plant?.sizes.find((s) => s.label === line.size)
  if (!plant || !sizeData) return null
  return {
    ...line,
    plant,
    sizeData,
    total: sizeData.price * line.qty,
    trees: (sizeData.trees ?? 0) * line.qty,
    m2: (sizeData.m2 ?? 0) * line.qty,
  }
}

export interface CartTotals {
  /** Sum of quantities (what the header badge shows). */
  itemCount: number
  subtotal: number
  /** Trees planted on SG-07 (saplings, houseplants). */
  trees: number
  /** m² of ground cover (moss, ferns). */
  groundM2: number
}

export function cartTotals(lines: readonly ResolvedLine[]): CartTotals {
  return lines.reduce<CartTotals>(
    (t, l) => ({
      itemCount: t.itemCount + l.qty,
      subtotal: t.subtotal + l.total,
      trees: t.trees + l.trees,
      groundM2: t.groundM2 + l.m2,
    }),
    { itemCount: 0, subtotal: 0, trees: 0, groundM2: 0 },
  )
}

/** "Scots pine 30 cm" / "Scots pine 3-pack": how a line is named in messages and labels. */
export function lineName(line: Pick<CartLine, 'slug' | 'size'>): string {
  const plant = getPlant(line.slug)
  return `${plant ? plant.name.join(' ') : line.slug} ${line.size}`
}

export const treesLabel = (n: number) => `${n} ${n === 1 ? 'tree' : 'trees'}`
