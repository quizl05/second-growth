import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '../lib/cn.ts'
import { NAV_ITEMS, headerLookFor, type HeaderLook } from '../lib/nav.ts'
import Container from './Container.tsx'
import { BagIcon, MenuIcon } from './icons.tsx'
import Logo from './Logo.tsx'
import MobileMenu, { MOBILE_MENU_ID } from './MobileMenu.tsx'

/** Static until the cart context lands in Stage 9. */
const CART_COUNT: number = 2
const cartLabel = `Cart, ${CART_COUNT} ${CART_COUNT === 1 ? 'item' : 'items'}`

const shell: Record<HeaderLook, string> = {
  float: 'absolute inset-x-0 top-0 z-40 pt-4 md:pt-6',
  bar: 'relative z-40 border-b border-hairline bg-mist text-charcoal',
  'bar-dark': 'relative z-40 border-b border-hairline-dark bg-charcoal text-ash-light',
}

/** Site header. Its look follows the route: pills over photography, a bar on mist or charcoal. */
export default function Header({ look: lookOverride }: { look?: HeaderLook }) {
  const { pathname } = useLocation()
  const look = lookOverride ?? headerLookFor(pathname)
  const dark = look === 'bar-dark'
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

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
                      'type-small inline-flex h-9 items-center rounded-full px-3 font-medium whitespace-nowrap transition-colors duration-200 lg:px-4',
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
          {/* Desktop cart pill — opens the drawer in Stage 9 */}
          <button
            type="button"
            aria-label={cartLabel}
            className={cn(
              'hidden h-11 items-center gap-2 rounded-full border px-4 font-medium transition-colors duration-200 md:inline-flex',
              dark
                ? 'border-ash-light/30 text-ash-light hover:border-ash-light'
                : 'border-charcoal bg-charcoal text-mist hover:border-soot hover:bg-soot',
            )}
          >
            <BagIcon className="size-4" />
            <span className="type-small font-medium">Cart</span>
            <span
              aria-hidden="true"
              className="type-mono-xs inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-lichen px-1.5 tracking-normal text-fern"
            >
              {CART_COUNT}
            </span>
          </button>

          {/* Mobile: cart circle + menu button */}
          <button
            type="button"
            aria-label={cartLabel}
            className={cn(
              'type-small inline-flex size-11 items-center justify-center rounded-full border font-medium transition-colors duration-200 md:hidden',
              dark ? 'border-ash-light/30 text-ash-light' : 'border-charcoal bg-charcoal text-mist',
            )}
          >
            {CART_COUNT}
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
