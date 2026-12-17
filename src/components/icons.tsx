/** Small stroke icons. Decorative: the control carrying them supplies the accessible name. */
const common = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function BagIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M3.5 5.5h9l-.7 8h-7.6z" />
      <path d="M6 5.5V4.5a2 2 0 0 1 4 0v1" />
    </svg>
  )
}

export function MenuIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M3 6h10M3 10h10" />
    </svg>
  )
}

export function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  )
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  )
}

export function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  )
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  )
}

export function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} {...common}>
      <path d="M10 3.5L5.5 8l4.5 4.5" />
    </svg>
  )
}
