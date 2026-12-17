import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const TOAST_MS = 4000

/** A short confirmation: `show(text)` puts it up, it leaves on its own. */
export function useToast() {
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null)
  const key = useRef(0)
  const show = useCallback((text: string) => setToast({ text, key: ++key.current }), [])
  const hide = useCallback(() => setToast(null), [])
  return { toast, show, hide }
}

/**
 * Bottom-centre charcoal pill with a polite live region. Hovering or focusing it holds it up.
 * The live region is always in the DOM, so screen readers hear the first message too.
 */
export default function Toast({ toast, onDone }: { toast: { text: string; key: number } | null; onDone: () => void }) {
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (!toast || held) return
    const t = window.setTimeout(onDone, TOAST_MS)
    return () => window.clearTimeout(t)
  }, [toast, held, onDone])

  return createPortal(
    <div role="status" aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 flex justify-center">
      {toast && (
        <p
          key={toast.key}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          className="pointer-events-auto max-w-120 animate-fade-in rounded-full bg-charcoal px-5 py-3 text-center type-small text-mist shadow-popover"
        >
          {toast.text}
        </p>
      )}
    </div>,
    document.body,
  )
}
