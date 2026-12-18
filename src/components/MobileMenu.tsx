import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router-dom'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock.ts'
import { useFocusTrap } from '../hooks/useFocusTrap.ts'
import { cn } from '../lib/cn.ts'
import { NAV_ITEMS } from '../lib/nav.ts'
import Container from './Container.tsx'
import Hairline from './Hairline.tsx'
import { CloseIcon } from './icons.tsx'
import Logo from './Logo.tsx'
import MonoLabel from './MonoLabel.tsx'

export const MOBILE_MENU_ID = 'mobile-menu'

interface MobileMenuProps {
  open: boolean
  onClose: () => void
}

/**
 * Full-screen charcoal menu for < 768px. Closes on a link, Esc, the close button,
 * or when the viewport grows to desktop. Focus is trapped and page scroll locked while open;
 * focus returns to the menu button on close.
 */
export default function MobileMenu({ open, onClose }: MobileMenuProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useBodyScrollLock(open)
  useFocusTrap(dialogRef, open, closeRef)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const desktop = window.matchMedia('(min-width: 48rem)')
    const onResize = () => {
      if (desktop.matches) onClose()
    }
    document.addEventListener('keydown', onKey)
    desktop.addEventListener('change', onResize)
    return () => {
      document.removeEventListener('keydown', onKey)
      desktop.removeEventListener('change', onResize)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      ref={dialogRef}
      id={MOBILE_MENU_ID}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      data-lenis-prevent
      className="ground-dark animate-fade-in fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-charcoal pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-ash-light"
    >
      <Container className="flex items-center justify-between pt-4">
        <Logo look="plain-dark" showTag={false} onClick={onClose} />
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="inline-flex size-11 items-center justify-center rounded-full border border-ash-light/30 transition-colors duration-200 hover:border-ash-light"
        >
          <CloseIcon className="size-4" />
        </button>
      </Container>

      <Container as="nav" aria-label="Main" className="mt-14 flex-1">
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'block py-3 font-display text-[2.75rem] leading-[1.05] font-light tracking-[-0.02em] transition-colors duration-200',
                    isActive ? 'text-lichen italic' : 'text-ash-light hover:text-mist',
                  )
                }
              >
                {item.label}
              </NavLink>
              <Hairline tone="dark" />
            </li>
          ))}
        </ul>
      </Container>

      <Container className="pt-10 pb-8">
        <MonoLabel size="xs" className="text-on-dark-muted">
          Est. after the fire
        </MonoLabel>
      </Container>
    </div>,
    document.body,
  )
}
