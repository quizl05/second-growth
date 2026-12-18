import { Link } from 'react-router-dom'
import { cn } from '../lib/cn.ts'
import MonoLabel from './MonoLabel.tsx'

interface LogoProps {
  /** pill = mist pill for photography; plain-light / plain-dark = no pill, on mist / charcoal */
  look: 'pill' | 'plain-light' | 'plain-dark'
  /** Show the "EST. AFTER THE FIRE" tag (hidden below lg regardless). */
  showTag?: boolean
  onClick?: () => void
  className?: string
}

export default function Logo({ look, showTag = true, onClick, className }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className={cn(
        'inline-flex h-11 items-center gap-3 rounded-full whitespace-nowrap transition-colors duration-200',
        look === 'pill' && 'bg-mist px-5 text-charcoal',
        look === 'plain-light' && 'text-charcoal',
        look === 'plain-dark' && 'text-ash-light',
        className,
      )}
    >
      <span className="font-display text-[1.375rem] leading-none font-normal tracking-[-0.01em] italic">Second Growth</span>
      <span className="sr-only">, home</span>
      {showTag && (
        <MonoLabel size="xs" aria-hidden="true" className={cn('hidden lg:inline', look === 'plain-dark' ? 'text-on-dark-muted' : 'text-moss')}>
          Est. after the fire
        </MonoLabel>
      )}
    </Link>
  )
}
