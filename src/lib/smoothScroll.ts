import type Lenis from 'lenis'

/*
  The one Lenis instance, shared outside React (scroll lock, route scroll reset, anchors).
  SmoothScrollProvider creates it on desktop with motion allowed; everywhere else it stays null and
  the page scrolls natively. Every helper here works the same either way.
*/

let lenis: Lenis | null = null
/** Open overlays holding the page still (mobile menu, cart drawer, dialogs). */
let locks = 0

export function getLenis(): Lenis | null {
  return lenis
}

/** Called by the provider. A new instance starts stopped if an overlay is already open. */
export function setLenis(next: Lenis | null): void {
  lenis = next
  if (lenis && locks > 0) lenis.stop()
}

/** Overlay opened: stop Lenis (native lock is in useBodyScrollLock). */
export function lockScroll(): void {
  locks += 1
  lenis?.stop()
}

/** Overlay closed: start Lenis again once the last one is gone. */
export function unlockScroll(): void {
  locks = Math.max(0, locks - 1)
  if (locks === 0) lenis?.start()
}

/**
 * Jump with no animation (route change, back/forward restore). Works while stopped. Lenis re-measures
 * first: the new page has just rendered and its height may not be known to Lenis yet.
 */
export function scrollToNow(y: number): void {
  if (lenis) {
    lenis.resize()
    lenis.scrollTo(y, { immediate: true, force: true })
  } else {
    window.scrollTo(0, y)
  }
}
