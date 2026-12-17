import { Outlet } from 'react-router-dom'
import Header from './Header.tsx'
import CartDrawer from './cart/CartDrawer.tsx'
import { useScrollReset } from '../hooks/useScrollReset.ts'

/** Shared shell for every route: skip link, header, main landmark. */
export default function Layout() {
  useScrollReset()
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-mist"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <CartDrawer />
    </>
  )
}
