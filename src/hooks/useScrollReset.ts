import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { scrollToTopNow } from '../lib/smoothScroll.ts'

/** Pass as Link `state` to keep the scroll position across a path change (plant-page thumbnails). */
export const KEEP_SCROLL = { keepScroll: true } as const

function wantsKeepScroll(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { keepScroll?: unknown }).keepScroll === true
}

/**
 * New pages open at the top. Not on back/forward (the browser restores those), not on query-only
 * changes (catalog filters), and not when the link asked to keep the position.
 * With Lenis on, the jump goes through Lenis (immediate), so its own position follows.
 */
export function useScrollReset(): void {
  const location = useLocation()
  const navigationType = useNavigationType()
  const lastPath = useRef(location.pathname)

  useLayoutEffect(() => {
    if (location.pathname === lastPath.current) return
    lastPath.current = location.pathname
    if (navigationType === 'POP' || wantsKeepScroll(location.state)) return
    scrollToTopNow()
  }, [location, navigationType])
}
