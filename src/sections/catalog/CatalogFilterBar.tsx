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
        'h-10 shrink-0 cursor-pointer rounded-full border px-4.5 type-small whitespace-nowrap pointer-coarse:h-11',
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
      className="flex flex-col gap-3 border-t border-hairline pt-4 pb-6 md:flex-row md:flex-wrap md:items-center md:gap-x-2 md:pb-8"
    >
      {/*
        Phones: the category pills are one row that scrolls sideways (its ends fade), and the dropdowns and
        checkbox sit on a second row. From 768 both rows dissolve into one wrapping bar.
      */}
      <div
        data-lenis-prevent-horizontal
        className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] edge-fade-x md:contents [&::-webkit-scrollbar]:hidden"
      >
        <CategoryPill active={filters.category === null} onClick={() => setCategory(null)} buttonRef={allRef}>
          All · {countAll(filters)}
        </CategoryPill>
        {categories.map((c) => (
          <CategoryPill key={c.id} active={filters.category === c.id} onClick={() => setCategory(c.id)}>
            {c.label}
          </CategoryPill>
        ))}
      </div>

      <Hairline orientation="vertical" className="mx-2 hidden h-7 self-center! md:block" />

      <div className="flex flex-wrap items-center gap-2 md:contents">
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

        <label className="ml-auto flex min-h-10 cursor-pointer items-center gap-2.5 type-small pointer-coarse:min-h-11">
          <input
            type="checkbox"
            checked={filters.treesOnly}
            onChange={(e) => onChange({ ...filters, treesOnly: e.target.checked })}
            className="size-4.5 cursor-pointer accent-olive"
          />
          {/* Short on phones so it shares the row with the dropdowns. */}
          <span className="md:hidden">Plants a tree</span>
          <span className="hidden md:inline">Only items that plant a tree</span>
        </label>
      </div>
    </div>
  )
}
