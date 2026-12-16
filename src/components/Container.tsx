import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { cn } from '../lib/cn.ts'

type ContainerProps<T extends ElementType> = {
  as?: T
} & Omit<ComponentPropsWithoutRef<T>, 'as'>

/**
 * Page column: content capped at 1344px and centred, 48px side padding (16px below 768).
 * Full width with the padding folded into max-width, so it never shrinks to fit inside flex or grid
 * parents; at 1920 the gutters grow.
 */
export default function Container<T extends ElementType = 'div'>({ as, className, ...rest }: ContainerProps<T>) {
  const Tag: ElementType = as ?? 'div'
  return <Tag className={cn('mx-auto w-full max-w-[86rem] px-4 md:max-w-[90rem] md:px-12', className)} {...rest} />
}
