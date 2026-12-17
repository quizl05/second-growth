import type { ReactNode, Ref } from 'react'
import Hairline from '../../components/Hairline.tsx'
import ListboxSelect from '../../components/ListboxSelect.tsx'
import {
  LIGHT_OPTIONS,
  SIZE_OPTIONS,
  SIZE_SHORT,
  countAll,
  type CatalogFilters,
} from '../../lib/catalog.ts'
import { categories } from '../../lib/content.ts'
import { cn } from '../../lib/cn.ts'
import type { CategoryId } from '../../lib/types.ts'

interface CatalogFilterBarProps {
  filters: CatalogFilters
  onChange: (next: CatalogFilters) => void
  /** The "All" pill, so focus has somewhere to go after "Clear filters". */
  allRef?: Ref<HTMLButtonElement>
}

function CategoryPill({
  active,
  onClick,
  children,
  buttonRef,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  buttonRef?: Ref<HTMLButtonElement>
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-10 cursor-pointer rounded-full border px-4.5 type-small whitespace-nowrap',
        'transition-[background-color,color,border-color] duration-200 ease-out active:translate-y-px motion-reduce:active:translate-y-0',
        active
          ? 'border-charcoal bg-charcoal text-mist'
          : 'border-ash bg-transparent text-charcoal hover:border-charcoal',
      )}
    >
      {children}
    </button>
  )
}

/** Category pills · Size and Light dropdowns · "Only items that plant a tree". */
export default function CatalogFilterBar({ filters, onChange, allRef }: CatalogFilterBarProps) {
  const setCategory = (category: CategoryId | null) => onChange({ ...filters, category })

  return (
    <div
      role="group"
      aria-label="Filters"
      className="flex flex-wrap items-center gap-x-2 gap-y-3 border-t border-hairline pt-4 pb-6 md:pb-8"
    >
      <CategoryPill active={filters.category === null} onClick={() => setCategory(null)} buttonRef={allRef}>
        All · {countAll(filters)}
      </CategoryPill>
      {categories.map((c) => (
        <CategoryPill key={c.id} active={filters.category === c.id} onClick={() => setCategory(c.id)}>
          {c.label}
        </CategoryPill>
      ))}

      <Hairline orientation="vertical" className="mx-2 hidden h-7 self-center! sm:block" />

      <ListboxSelect
        label="Size"
        anyLabel="Any size"
        options={SIZE_OPTIONS}
        value={filters.size}
        onChange={(size) => onChange({ ...filters, size })}
        renderValue={(v) => SIZE_SHORT[v]}
      />
      <ListboxSelect
        label="Light"
        anyLabel="Any light"
        options={LIGHT_OPTIONS}
        value={filters.light}
        onChange={(light) => onChange({ ...filters, light })}
      />

      <label className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 type-small sm:ml-auto sm:w-auto">
        <input
          type="checkbox"
          checked={filters.treesOnly}
          onChange={(e) => onChange({ ...filters, treesOnly: e.target.checked })}
          className="size-4.5 cursor-pointer accent-olive"
        />
        Only items that plant a tree
      </label>
    </div>
  )
}
