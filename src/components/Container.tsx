import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { cn } from '../lib/cn.ts'

type ContainerProps<T extends ElementType> = {
  as?: T
} & Omit<ComponentPropsWithoutRef<T>, 'as'>

/**
 * Page column: content capped at 1344px and centred, 48px side padding (16px below 768).
 * content-box sizing so the cap applies to the content, not the padding: at 1920 the gutters grow.
 */
export default function Container<T extends ElementType = 'div'>({ as, className, ...rest }: ContainerProps<T>) {
  const Tag: ElementType = as ?? 'div'
  return <Tag className={cn('mx-auto box-content max-w-[84rem] px-4 md:px-12', className)} {...rest} />
}
