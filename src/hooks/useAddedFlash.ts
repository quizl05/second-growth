import { useCallback, useEffect, useRef, useState } from 'react'

/** "Added ✓" confirmation on an add-to-cart button: true for `ms` after each flash(). */
export function useAddedFlash(ms = 1200): [added: boolean, flash: () => void] {
  const [added, setAdded] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const flash = useCallback(() => {
    window.clearTimeout(timer.current)
    setAdded(true)
    timer.current = window.setTimeout(() => setAdded(false), ms)
  }, [ms])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return [added, flash]
}
