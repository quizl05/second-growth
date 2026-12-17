import { useEffect, type ReactNode } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useFinePointer, usePrefersReducedMotion } from '../hooks/useMediaQuery.ts'
import { setLenis } from '../lib/smoothScroll.ts'

gsap.registerPlugin(ScrollTrigger)

/** GSAP's default lag smoothing, restored when Lenis goes away. */
const LAG_THRESHOLD = 500
const LAG_ADJUSTED = 33

/** In-page "#id" link (skip link and the like) in this document, or null. */
function sameDocumentHash(target: EventTarget | null): { link: HTMLAnchorElement; hash: string } | null {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href^="#"]') : null
  const hash = link?.getAttribute('href')
  return link && hash && hash.length > 1 ? { link, hash } : null
}

/**
 * Smooth scroll for mouse and trackpad. One Lenis instance, stepped by gsap.ticker (lag smoothing off,
 * so the two clocks never drift) and feeding ScrollTrigger on every scroll.
 * Off, with native scroll, on touch-first devices (no syncTouch) and with reduced motion. Toggles live
 * if either preference changes.
 */
export default function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion()
  const finePointer = useFinePointer()
  const enabled = finePointer && !reduced

  useEffect(() => {
    if (!enabled) return
    const lenis = new Lenis({ autoRaf: false, syncTouch: false, anchors: false })
    const offScroll = lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    setLenis(lenis)

    // In-page links: Lenis scrolls, then focus moves as the native jump would (the skip link relies on it).
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const found = sameDocumentHash(e.target)
      if (!found) return
      let target: HTMLElement | null = null
      try {
        target = document.querySelector<HTMLElement>(decodeURIComponent(found.hash))
      } catch {
        return
      }
      if (!target) return
      e.preventDefault()
      lenis.scrollTo(target)
      if (!target.hasAttribute('tabindex') && !target.matches('a[href], button, input, select, textarea')) {
        target.setAttribute('tabindex', '-1')
      }
      target.focus({ preventScroll: true })
      history.replaceState(history.state, '', found.hash)
    }
    document.addEventListener('click', onClick)

    return () => {
      document.removeEventListener('click', onClick)
      setLenis(null)
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(LAG_THRESHOLD, LAG_ADJUSTED)
      offScroll()
      lenis.destroy()
    }
  }, [enabled])

  return children
}
