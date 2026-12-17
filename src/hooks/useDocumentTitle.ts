import { useEffect } from 'react'

const SUFFIX = 'Second Growth'

/**
 * Every page names itself: "<page> — Second Growth". Set on mount and whenever it changes; the next page
 * sets its own, so nothing is restored on unmount. Runs before the page transition moves focus.
 */
export function useDocumentTitle(page: string): void {
  useEffect(() => {
    document.title = `${page} — ${SUFFIX}`
  }, [page])
}
