import { useEffect, useLayoutEffect, type ReactNode, type RefObject } from 'react'
import { useNavigate, useNavigationType } from 'react-router-dom'
import { handleDocumentClick, onSettled, registerNavigate, revealNewPage } from '../lib/pageTransition.ts'
import { armReveals } from '../lib/reveal.ts'

interface PageFrameProps {
  shellRef: RefObject<HTMLElement | null>
  children: ReactNode
}

/**
 * One per page (Layout re-keys it on every route change). The old page was frozen when the URL changed
 * (lib/pageTransition.ts); mounting grows the new one in over it, then arms its reveals once settled.
 */
export default function PageFrame({ shellRef, children }: PageFrameProps) {
  const navigationType = useNavigationType()

  // Same commit as the new page, before paint: hide it behind the mask over the frozen old page.
  useLayoutEffect(() => {
    const shell = shellRef.current
    if (shell) revealNewPage(shell, navigationType === 'POP')
    // Mount only: the frame is re-keyed per route.
  }, [])

  useEffect(() => {
    const main = shellRef.current?.querySelector('main')
    if (!main) return
    let disarm: (() => void) | null = null
    const off = onSettled(() => {
      disarm = armReveals(main)
    })
    return () => {
      off()
      disarm?.()
    }
  }, [shellRef])

  return children
}

/** Layout-level wiring: click points and queued clicks, and a navigate for the queue to replay. */
export function usePageTransitions(): void {
  const navigate = useNavigate()
  useEffect(() => {
    registerNavigate((to) => navigate(to))
    document.addEventListener('click', handleDocumentClick, true)
    return () => {
      registerNavigate(null)
      document.removeEventListener('click', handleDocumentClick, true)
    }
  }, [navigate])
}
