import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '../lib/cn.ts'
import { NAV_ITEMS, headerLookFor, type HeaderLook } from '../lib/nav.ts'
import Container from './Container.tsx'
import { BagIcon, MenuIcon } from './icons.tsx'
import Logo from './Logo.tsx'
import MobileMenu, { MOBILE_MENU_ID } from './MobileMenu.tsx'
import { CART_DRAWER_ID } from './cart/CartDrawer.tsx'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery.ts'
import { useCart } from '../state/cartContext.ts'

/** Read as "Cart, N items": the visible text plus screen-reader-only words around the count. */
const itemsWord = (count: number) => (count === 1 ? 'item' : 'items')

/** A small pop on the cart count whenever something is added (none with reduced motion). */
function useBadgePop(addCount: number) {
  const desktopRef = useRef<HTMLSpanElement>(null)
  const mobileRef = useRef<HTMLButtonElement>(null)
  const reduced = usePrefersReducedMotion()
  const seen = useRef(addCount)
  useEffect(() => {
    if (addCount === seen.current) return
    seen.current = addCount
    if (reduced) return
    const tweens = [
      gsap.fromTo(desktopRef.current, { scale: 1 }, { scale: 1.35, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1 }),
      gsap.fromTo(mobileRef.current, { scale: 1 }, { scale: 1.12, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1 }),
    ]
    return () => tweens.forEach((t) => t.progress(1).kill())
  }, [addCount, reduced])
  return { desktopRef, mobileRef }
}

const shell: Record<HeaderLook, string> = {
  float: 'absolute inset-x-0 top-0 z-40 pt-4 md:pt-6',
  bar: 'relative z-40 border-b border-hairline bg-mist text-charcoal',
  'bar-dark': 'ground-dark relative z-40 border-b border-hairline-dark bg-charcoal text-ash-light',
}

/** Site header. Its look follows the route: pills over photography, a bar on mist or charcoal. */
export default function Header({ look: lookOverride }: { look?: HeaderLook }) {
  const { pathname } = useLocation()
  const look = lookOverride ?? headerLookFor(pathname)
  const dark = look === 'bar-dark'
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const { totals, addCount, isOpen: cartOpen, openCart } = useCart()
  const count = totals.itemCount
  const { desktopRef, mobileRef } = useBadgePop(addCount)
  const cartButton = {
    onClick: openCart,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': cartOpen,
    'aria-controls': CART_DRAWER_ID,
  }

  // Close the menu whenever the route changes (back/forward included).
  const lastPath = useRef(pathname)
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname
      setMenuOpen(false)
    }
  }, [pathname])

  return (
    <header className={shell[look]}>
      <Container
        className={cn(
          // Between 768 and 1024 the nav sits between logo and cart; from lg it is centred on the page.
          'grid grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr]',
          look !== 'float' && 'h-[4.5rem]',
        )}
      >
        <Logo look={look === 'float' ? 'pill' : dark ? 'plain-dark' : 'plain-light'} className="justify-self-start" />

        {/* Desktop nav */}
        <nav aria-label="Main" className="hidden justify-self-center md:block">
          <ul className={cn('flex items-center gap-1', look === 'float' && 'rounded-full bg-mist p-1 text-charcoal')}>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'type-small inline-flex h-9 items-center pointer-coarse:h-11 rounded-full px-3 font-medium whitespace-nowrap transition-colors duration-200 lg:px-4',
                      isActive
                        ? dark
                          ? 'bg-mist text-charcoal'
                          : 'bg-charcoal text-mist'
                        : dark
                          ? 'text-ash-light hover:bg-ash-light/10'
                          : 'text-charcoal hover:bg-charcoal/8',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          {/* Desktop cart pill: opens the drawer */}
          <button
            type="button"
            {...cartButton}
            className={cn(
              'hidden h-11 cursor-pointer items-center gap-2 rounded-full border px-4 font-medium transition-colors duration-200 md:inline-flex',
              dark
                ? 'border-ash-light/30 text-ash-light hover:border-ash-light'
                : 'border-charcoal bg-charcoal text-mist hover:border-soot hover:bg-soot',
            )}
          >
            <BagIcon className="size-4" />
            <span className="type-small font-medium">
              Cart<span className="sr-only">,</span>
            </span>{' '}
            <span
              ref={desktopRef}
              className="type-mono-xs inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-lichen px-1.5 tracking-normal text-fern"
            >
              {count}
            </span>
            <span className="sr-only"> {itemsWord(count)}</span>
          </button>

          {/* Mobile: cart circle + menu button */}
          <button
            ref={mobileRef}
            type="button"
            {...cartButton}
            className={cn(
              'type-small inline-flex size-11 cursor-pointer items-center justify-center rounded-full border font-medium transition-colors duration-200 md:hidden',
              dark ? 'border-ash-light/30 text-ash-light' : 'border-charcoal bg-charcoal text-mist',
            )}
          >
            <span className="sr-only">Cart, </span>
            {count}
            <span className="sr-only"> {itemsWord(count)}</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls={MOBILE_MENU_ID}
            aria-haspopup="dialog"
            className={cn(
              'inline-flex size-11 items-center justify-center rounded-full border transition-colors duration-200 md:hidden',
              look === 'float' && 'border-mist bg-mist text-charcoal',
              look === 'bar' && 'border-hairline text-charcoal hover:border-charcoal',
              dark && 'border-mist bg-mist text-charcoal',
            )}
          >
            <MenuIcon className="size-4" />
          </button>
        </div>
      </Container>

      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </header>
  )
}
