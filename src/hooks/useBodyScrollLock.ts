import { useEffect } from 'react'
import { lockScroll, unlockScroll } from '../lib/smoothScroll.ts'

/**
 * Lock page scroll while `locked` is true; keeps the layout from shifting when the scrollbar disappears.
 * Stops Lenis too (if it is running), so wheel and keys move nothing behind the overlay.
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    const html = document.documentElement
    const scrollbar = window.innerWidth - html.clientWidth
    const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight }
    html.style.overflow = 'hidden'
    lockScroll()
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`
    return () => {
      unlockScroll()
      html.style.overflow = prev.overflow
      html.style.paddingRight = prev.paddingRight
    }
  }, [locked])
}
