import { cn } from '../lib/cn.ts'

/** Lichen sapling glyph (from the cart frame). Decorative: the text beside it carries the count. */
export function TreeGlyph({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width={compact ? 12 : 18}
      height={compact ? 19 : 28}
      viewBox="0 0 18 28"
      className="shrink-0 fill-lichen"
    >
      <path d="M9 1L2 13h4L1 21h16l-5-8h4z M8 21h2v6H8z" />
    </svg>
  )
}

/** One glyph per tree up to `cap`, then "+N". */
export function TreeRow({ count, cap = 10, className }: { count: number; cap?: number; className?: string }) {
  const shown = Math.min(count, cap)
  return (
    <span aria-hidden="true" className={cn('flex flex-wrap items-center gap-1', className)}>
      {Array.from({ length: shown }, (_, i) => (
        <TreeGlyph key={i} />
      ))}
      {count > shown && <span className="ml-1.5 type-mono text-lichen">+{count - shown}</span>}
    </span>
  )
}
