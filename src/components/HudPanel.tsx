import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { cn } from '../lib/cn.ts'

type HudPanelProps<T extends ElementType> = {
  as?: T
} & Omit<ComponentPropsWithoutRef<T>, 'as'>

/**
 * Dark glass panel for HUD readouts over photography only:
 * blur 14px, charcoal 58%, 1px ash-light 18% border, 4px radius.
 * Falls back to near-solid charcoal where backdrop-filter is unsupported.
 */
export default function HudPanel<T extends ElementType = 'div'>({ as, className, ...rest }: HudPanelProps<T>) {
  const Tag: ElementType = as ?? 'div'
  return <Tag className={cn('hud-glass p-4', className)} {...rest} />
}
