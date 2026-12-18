import { useLocation } from 'react-router-dom'
import { headerLookFor } from '../lib/nav.ts'
import { cn } from '../lib/cn.ts'
import Container from './Container.tsx'
import MonoLabel from './MonoLabel.tsx'

/**
 * Site footer: one hairline row with the concept note. It continues the page's ground: charcoal under
 * the forest hero and the planting flow, mist everywhere else.
 */
export default function Footer() {
  const { pathname } = useLocation()
  const path = pathname.replace(/\/+$/, '') || '/'
  const dark = path === '/' || headerLookFor(path) === 'bar-dark'
  return (
    <footer
      className={cn(
        'border-t',
        dark ? 'ground-dark border-hairline-dark bg-charcoal text-on-dark-muted' : 'border-hairline bg-mist text-moss',
      )}
    >
      <Container className="py-6">
        <MonoLabel as="p" size="xs" className="max-w-3xl">
          Second Growth is a portfolio concept. Brand, fund, plots and figures are fictional. No payment is taken.
        </MonoLabel>
      </Container>
    </footer>
  )
}
