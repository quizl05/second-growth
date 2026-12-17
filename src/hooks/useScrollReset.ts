import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { scrollToNow } from '../lib/smoothScroll.ts'

/** Pass as Link `state` to keep the scroll position across a path change (plant-page thumbnails). */
export const KEEP_SCROLL = { keepScroll: true } as const

const STORAGE_KEY = 'sg:scroll:v1'

function wantsKeepScroll(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { keepScroll?: unknown }).keepScroll === true
}

function loadPositions(): Map<string, number> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return new Map(raw ? (JSON.parse(raw) as [string, number][]) : [])
  } catch {
    return new Map()
  }
}

/** Scroll position per history entry, kept for the tab's lifetime. */
const positions = loadPositions()

/** The first entry of every page load has key "default", so the path is part of the id. */
const entryId = (key: string, pathname: string) => `${key}|${pathname}`

/** A first load restores only when the browser itself is returning (reload, back/forward from another site). */
function isReturningLoad(): boolean {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return nav?.type === 'reload' || nav?.type === 'back_forward'
}

/**
 * New pages open at the top; back/forward and reload return to where that entry was left.
 * Restoration is manual (not the browser's): the browser would restore on popstate, before the page
 * transition has frozen the old page, and the frozen copy would show the jump.
 * Query-only changes (catalog filters) and links that ask to keep the position do not move.
 * The jump runs in the commit that renders the new page, under the frozen copy, so it is never seen.
 */
export function useScrollReset(): void {
  const location = useLocation()
  const navigationType = useNavigationType()
  const lastPath = useRef<string | null>(null)
  const currentId = useRef(entryId(location.key, location.pathname))

  useEffect(() => {
    history.scrollRestoration = 'manual'
    const save = () => positions.set(currentId.current, window.scrollY)
    const persist = () => {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...positions].slice(-50)))
      } catch {
        /* storage full or blocked: positions still work within this page load */
      }
    }
    window.addEventListener('scroll', save, { passive: true })
    window.addEventListener('pagehide', persist)
    return () => {
      window.removeEventListener('scroll', save)
      window.removeEventListener('pagehide', persist)
    }
  }, [])

  useLayoutEffect(() => {
    currentId.current = entryId(location.key, location.pathname)
    const first = lastPath.current === null
    if (location.pathname === lastPath.current) return
    lastPath.current = location.pathname
    if (wantsKeepScroll(location.state)) return
    if (navigationType === 'POP') {
      const saved = positions.get(currentId.current)
      if (!first) scrollToNow(saved ?? 0)
      else if (saved !== undefined && isReturningLoad()) scrollToNow(saved)
    } else if (!first) {
      scrollToNow(0)
    }
  }, [location, navigationType])
}
