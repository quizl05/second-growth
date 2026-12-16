import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { cn } from '../lib/cn.ts'

type MonoLabelProps<T extends ElementType> = {
  as?: T
  /** xs = 11px / +0.08em, sm = 12px / +0.06em */
  size?: 'xs' | 'sm'
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'size'>

/** Data / HUD label: IBM Plex Mono, uppercase, slight tracking. Colour inherits. */
export default function MonoLabel<T extends ElementType = 'span'>({ as, size = 'sm', className, ...rest }: MonoLabelProps<T>) {
  const Tag: ElementType = as ?? 'span'
  return <Tag className={cn(size === 'xs' ? 'type-mono-xs' : 'type-mono', className)} {...rest} />
}
