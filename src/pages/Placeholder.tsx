import type { ReactNode } from 'react'
import { cn } from '../lib/cn.ts'

interface PlaceholderProps {
  route: string
  title: string
  /** light = mist, dark = charcoal (/plant), photo = mid-grey stand-in for photography until the real scenes land */
  tone?: 'light' | 'dark' | 'photo'
  /** Leave room for the floating header, which overlaps the page. */
  underFloatingHeader?: boolean
  children?: ReactNode
}

/** Temporary stand-in for pages that are built in later stages. */
export default function Placeholder({ route, title, tone = 'light', underFloatingHeader = false, children }: PlaceholderProps) {
  return (
    <div
      className={cn(
        'min-h-[calc(100dvh-4.5rem)] px-4 pb-8 md:px-12',
        underFloatingHeader ? 'min-h-dvh pt-28' : 'pt-8',
        tone === 'dark' && 'ground-dark bg-charcoal text-ash-light',
        tone === 'light' && 'bg-mist text-charcoal',
        tone === 'photo' && 'bg-ash text-charcoal',
      )}
    >
      <p className={cn('type-mono', tone === 'dark' ? 'text-on-dark-muted' : 'text-soot')}>{route}</p>
      <h1 className="type-h2 mt-2">{title}</h1>
      {children}
    </div>
  )
}
