/*
  The catalog's last filter query, so "SHOP" in the plant-page breadcrumb returns to the same filtered view.
  sessionStorage: per tab, survives reloads. Storage can throw (private mode, blocked site data), so every
  access is guarded and the fallback is plain /shop.
*/
const KEY = 'sg:shop-query'

export function rememberShopQuery(query: string): void {
  try {
    if (query) sessionStorage.setItem(KEY, query)
    else sessionStorage.removeItem(KEY)
  } catch {
    /* storage unavailable: the breadcrumb falls back to /shop */
  }
}

/** "/shop" or "/shop?category=saplings&…" */
export function shopHref(): string {
  try {
    const query = sessionStorage.getItem(KEY)
    return query ? `/shop?${query}` : '/shop'
  } catch {
    return '/shop'
  }
}
