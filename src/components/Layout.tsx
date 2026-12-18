import { Suspense, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header.tsx'
import Footer from './Footer.tsx'
import CartDrawer from './cart/CartDrawer.tsx'
import PageFrame, { usePageTransitions } from './PageFrame.tsx'
import { useScrollReset } from '../hooks/useScrollReset.ts'
import { transitionKey } from '../lib/pageTransition.ts'

/**
 * Shared shell for every route: skip link, header, main and footer landmarks.
 * Header and main sit in one shell so a page transition reveals both together (lib/pageTransition.ts).
 */
export default function Layout() {
  useScrollReset()
  usePageTransitions()
  const { pathname } = useLocation()
  const shellRef = useRef<HTMLDivElement>(null)
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-mist"
      >
        Skip to content
      </a>
      <div ref={shellRef} data-page-shell="">
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          <PageFrame key={transitionKey(pathname)} shellRef={shellRef}>
            <Suspense fallback={<div className="min-h-svh" />}>
              <Outlet />
            </Suspense>
          </PageFrame>
        </main>
        <Footer />
      </div>
      <CartDrawer />
    </>
  )
}
