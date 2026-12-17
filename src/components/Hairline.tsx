import { cn } from '../lib/cn.ts'

interface HairlineProps {
  /** light = #CFCAC1 on light grounds, dark = ash-light 16% on dark grounds */
  tone?: 'light' | 'dark'
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

/** 1px rule. Decorative, so hidden from assistive tech. */
export default function Hairline({ tone = 'light', orientation = 'horizontal', className }: HairlineProps) {
  return (
    <div
      aria-hidden="true"
      data-reveal={orientation === 'horizontal' ? 'rule' : undefined}
      className={cn(
        'shrink-0',
        tone === 'light' ? 'bg-hairline' : 'bg-hairline-dark',
        orientation === 'horizontal' ? 'h-px w-full' : 'w-px self-stretch',
        className,
      )}
    />
  )
}
