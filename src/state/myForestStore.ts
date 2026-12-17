import { useSyncExternalStore } from 'react'
import type { CartLine } from './cart.ts'

/*
  What the visitor has funded, kept in localStorage. Every demo checkout and every "Plant a tree"
  donation adds an order here; My forest reads it back (src/lib/myForest.ts derives the figures).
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
/** Same-tab writers announce changes with this event; other tabs get the native `storage` event. */
const CHANGE_EVENT = 'sg:my-forest-change'

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(MY_FOREST_STORAGE_KEY)
  } catch {
    return null
  }
}

function parse(raw: string | null): MyForestRecord {
  if (!raw) return EMPTY
  try {
    const parsed = JSON.parse(raw) as Partial<MyForestRecord>
    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.filter(
          (o): o is ForestOrder =>
            typeof o === 'object' &&
            o !== null &&
            typeof o.id === 'string' &&
            typeof o.placedAt === 'string' &&
            typeof o.plot === 'string' &&
            Number.isFinite(o.trees) &&
            Number.isFinite(o.m2),
        )
      : []
    return {
      trees: Number.isFinite(parsed.trees) ? Number(parsed.trees) : 0,
      m2: Number.isFinite(parsed.m2) ? Number(parsed.m2) : 0,
      orders,
    }
  } catch {
    return EMPTY
  }
}

export function loadMyForest(): MyForestRecord {
  return parse(readRaw())
}

function write(next: MyForestRecord | null) {
  try {
    if (next) window.localStorage.setItem(MY_FOREST_STORAGE_KEY, JSON.stringify(next))
    else window.localStorage.removeItem(MY_FOREST_STORAGE_KEY)
  } catch {
    // Storage unavailable: nothing to persist.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Add an order to the record and return it. Works in memory if storage is unavailable. */
export function recordForestOrder(order: Omit<ForestOrder, 'id' | 'placedAt'>): ForestOrder {
  const full: ForestOrder = {
    ...order,
    id: `ORD-${Date.now().toString(36).toUpperCase()}`,
    placedAt: new Date().toISOString(),
  }
  const current = loadMyForest()
  write({
    trees: current.trees + order.trees,
    m2: current.m2 + order.m2,
    orders: [...current.orders, full],
  })
  return full
}

/** "Reset demo data": forget every order and certificate in this browser. */
export function resetMyForest(): void {
  write(null)
}

/* ---------- live hook ---------- */

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === MY_FOREST_STORAGE_KEY) onChange()
  }
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

// The snapshot must be stable between renders: re-parse only when the stored string changes.
let cachedRaw: string | null | undefined
let cachedRecord: MyForestRecord = EMPTY
function getSnapshot(): MyForestRecord {
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedRecord = parse(raw)
  }
  return cachedRecord
}

/** The record, kept current across this tab and others. */
export function useMyForestRecord(): MyForestRecord {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY)
}
