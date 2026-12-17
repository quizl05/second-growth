import type { ReactNode } from 'react'

/**
 * One line of a revealed headline (data-reveal="lines"): an outer clip and an inner block that rises.
 * Put the line's own classes (type-italic-line, colour) here. `inline` keeps a short heading on one line.
 */
export default function Line({ className, inline, children }: { className?: string; inline?: boolean; children: ReactNode }) {
  return (
    <span data-line={inline ? 'inline' : ''} className={className}>
      <span>{children}</span>
    </span>
  )
}
