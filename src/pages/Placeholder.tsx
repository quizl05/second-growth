import type { ReactNode } from 'react'

/** Temporary stand-in for pages that are built in later stages. */
export default function Placeholder({ route, title, children }: { route: string; title: string; children?: ReactNode }) {
  return (
    <main className="min-h-screen p-8">
      <p className="font-mono text-xs uppercase tracking-wider text-moss">{route}</p>
      <h1 className="font-display text-4xl font-light">{title}</h1>
      {children}
    </main>
  )
}
