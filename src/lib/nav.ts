export interface NavItem {
  to: string
  label: string
  /** Match the path exactly (the Forest link at "/" would otherwise match everything). */
  end?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Forest', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/plant', label: 'Plant a tree' },
  { to: '/my-forest', label: 'My forest' },
]

/**
 * float    — separate pills over photography (/ and /my-forest)
 * bar      — one row on mist with a bottom hairline (/shop, /shop/:slug, everything else)
 * bar-dark — the same row on charcoal (/plant)
 */
export type HeaderLook = 'float' | 'bar' | 'bar-dark'

export function headerLookFor(pathname: string): HeaderLook {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/' || path === '/my-forest') return 'float'
  if (path === '/plant') return 'bar-dark'
  return 'bar'
}
