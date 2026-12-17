import type { CartLine } from './cart.ts'

/*
  What the visitor has funded, kept in localStorage. Every demo checkout (and, from Stage 10, every
  "Plant a tree" donation) adds an order here; My forest (Stage 11) reads the totals.
  Concept only: no payment is taken and nothing leaves the browser.
*/

export const MY_FOREST_STORAGE_KEY = 'sg:my-forest:v1'

export interface ForestOrder {
  id: string
  /** ISO date-time */
  placedAt: string
  source: 'cart' | 'donation'
  plot: string
  trees: number
  m2: number
  lines?: CartLine[]
  /** Donations only: the certificate. */
  name?: string
  dedication?: string
  certificate?: string
}

export interface MyForestRecord {
  trees: number
  m2: number
  orders: ForestOrder[]
}

const EMPTY: MyForestRecord = { trees: 0, m2: 0, orders: [] }

export function loadMyForest(): MyForestRecord {
  try {
    const raw = window.localStorage.getItem(MY_FOREST_STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as Partial<MyForestRecord>
    const orders = Array.isArray(parsed.orders) ? parsed.orders : []
    return {
      trees: Number.isFinite(parsed.trees) ? Number(parsed.trees) : 0,
      m2: Number.isFinite(parsed.m2) ? Number(parsed.m2) : 0,
      orders,
    }
  } catch {
    return EMPTY
  }
}

/** Add an order to the record and return it. Works in memory if storage is unavailable. */
export function recordForestOrder(order: Omit<ForestOrder, 'id' | 'placedAt'>): ForestOrder {
  const full: ForestOrder = {
    ...order,
    id: `ORD-${Date.now().toString(36).toUpperCase()}`,
    placedAt: new Date().toISOString(),
  }
  const current = loadMyForest()
  const next: MyForestRecord = {
    trees: current.trees + order.trees,
    m2: current.m2 + order.m2,
    orders: [...current.orders, full],
  }
  try {
    window.localStorage.setItem(MY_FOREST_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Nothing to do: the confirmation still shows.
  }
  return full
}
