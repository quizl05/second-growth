import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '../lib/cn.ts'
import { CheckIcon, ChevronDownIcon } from './icons.tsx'

export interface ListboxOption<T extends string> {
  value: T
  label: string
}

interface ListboxSelectProps<T extends string> {
  /** Name of the filter, e.g. "Light". Shown on the button while nothing is picked. */
  label: string
  /** Label for the "no filter" option, e.g. "Any light". */
  anyLabel: string
  options: readonly ListboxOption<T>[]
  value: T | null
  onChange: (value: T | null) => void
  /** Button text once a value is picked; defaults to the option label. */
  renderValue?: (value: T) => string
  className?: string
}

/**
 * Single-select dropdown: a pill button that opens a listbox (WAI-ARIA "select-only combobox" pattern,
 * built as button + listbox). Keyboard: Enter / Space / ↓ / ↑ open; ↑ ↓ Home End move; Enter / Space
 * pick; Esc closes; Tab closes and moves on; typing a letter jumps to the next match.
 */
export default function ListboxSelect<T extends string>({
  label,
  anyLabel,
  options,
  value,
  onChange,
  renderValue,
  className,
}: ListboxSelectProps<T>) {
  const id = useId()
  const buttonId = `${id}-button`
  const listId = `${id}-list`
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  // Index 0 is "any"; options follow.
  const items: { value: T | null; label: string }[] = [{ value: null, label: anyLabel }, ...options]
  const selectedIndex = Math.max(0, items.findIndex((item) => item.value === value))
  const picked = value !== null ? options.find((o) => o.value === value) : undefined
  const buttonText = picked ? (renderValue ? renderValue(picked.value) : picked.label) : label

  const openAt = (index: number) => {
    setActive(index)
    setOpen(true)
  }

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  const choose = (index: number) => {
    onChange(items[index].value)
    close(true)
  }

  // Move focus into the list when it opens, so arrow keys and screen readers land there.
  useEffect(() => {
    if (open) listRef.current?.focus()
  }, [open])

  // Keep the active option in view in short viewports.
  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  // Click or tap outside closes without choosing.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const onButtonKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openAt(e.key === 'ArrowUp' && value === null ? items.length - 1 : selectedIndex)
    }
  }

  const typeahead = useRef({ text: '', at: 0 })

  const onListKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = items.length - 1
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => Math.min(last, i + 1))
        return
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => Math.max(0, i - 1))
        return
      case 'Home':
      case 'PageUp':
        e.preventDefault()
        setActive(0)
        return
      case 'End':
      case 'PageDown':
        e.preventDefault()
        setActive(last)
        return
      case 'Enter':
      case ' ':
        e.preventDefault()
        choose(active)
        return
      case 'Escape':
        e.preventDefault()
        close(true)
        return
      case 'Tab':
        setOpen(false)
        return
    }
    if (e.key.length === 1 && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const now = performance.now()
      const t = typeahead.current
      t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase()
      t.at = now
      const order = items.map((_, i) => (active + 1 + i) % items.length)
      const match = order.find((i) => items[i].label.toLowerCase().startsWith(t.text))
      if (match !== undefined) setActive(match)
    }
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${picked ? picked.label : anyLabel.toLowerCase()}`}
        onClick={() => (open ? close(false) : openAt(selectedIndex))}
        onKeyDown={onButtonKeyDown}
        className={cn(
          'inline-flex h-10 cursor-pointer items-center gap-1.5 pointer-coarse:h-11 rounded-full border pr-3.5 pl-4.5 type-small whitespace-nowrap',
          'transition-[background-color,color,border-color] duration-200 ease-out',
          picked
            ? 'border-charcoal bg-charcoal text-mist hover:border-soot hover:bg-soot'
            : 'border-ash bg-transparent text-charcoal hover:border-charcoal',
        )}
      >
        <span>{buttonText}</span>
        <ChevronDownIcon
          className={cn('size-3.5 transition-transform duration-200 ease-out motion-reduce:transition-none', open && 'rotate-180')}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={buttonId}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKeyDown}
          data-lenis-prevent
          onBlur={(e) => {
            if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
          }}
          className={cn(
            'absolute top-[calc(100%+0.5rem)] left-0 z-30 max-h-[min(20rem,60dvh)] w-max min-w-60 max-w-[calc(100vw-2rem)] overflow-y-auto',
            'rounded-panel border border-hairline bg-mist p-1.5 shadow-popover outline-none',
            'animate-fade-in',
          )}
        >
          {items.map((item, i) => {
            const selected = i === selectedIndex
            return (
              <li
                key={item.value ?? '__any'}
                id={`${id}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={selected}
                onPointerMove={() => setActive(i)}
                onClick={() => choose(i)}
                className={cn(
                  'flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-[3px] px-3 py-2.5 type-small pointer-coarse:min-h-11',
                  i === active ? 'bg-haze text-charcoal' : 'text-soot',
                )}
              >
                <span>{item.label}</span>
                <CheckIcon className={cn('size-3.5 shrink-0', selected ? 'opacity-100' : 'opacity-0')} />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
