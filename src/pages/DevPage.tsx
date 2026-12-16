import type { ReactNode } from 'react'
import Container from '../components/Container.tsx'
import Hairline from '../components/Hairline.tsx'
import HudPanel from '../components/HudPanel.tsx'
import MonoLabel from '../components/MonoLabel.tsx'
import PillButton from '../components/PillButton.tsx'
import { cn } from '../lib/cn.ts'
import burntBg from '../assets/images/hero/forest-burnt-bg.webp'

/** Temporary primitives sheet (Stage 2). Dev builds only; remove once the real pages exist. */
export default function DevPage() {
  return (
    <main>
      <Ground tone="light" />
      <Ground tone="dark" />
      <section className="bg-charcoal py-16 text-ash-light">
        <Container>
          <MonoLabel className="text-on-dark-muted">HudPanel · glass over photography only</MonoLabel>
          <div className="relative mt-6 overflow-hidden rounded-[var(--radius-card)]">
            <img src={burntBg} alt="Burnt forest slope, used as a backdrop for the glass panel test" className="block h-[28rem] w-full object-cover" />
            <HudPanel as="aside" aria-label="Field plot SG-07" className="absolute top-6 right-6 w-[min(20rem,calc(100%-3rem))]">
              <div className="flex items-center justify-between text-lichen">
                <MonoLabel size="xs">Field plot SG-07</MonoLabel>
                <MonoLabel size="xs">Live</MonoLabel>
              </div>
              <p className="type-h2 mt-2 !text-[1.375rem]">
                Lakeside slope, <em className="font-light italic">burn scar</em>
              </p>
              <Hairline tone="dark" className="my-3" />
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <MonoLabel as="dt" size="xs" className="text-on-dark-muted">Area</MonoLabel>
                  <dd className="type-mono mt-1 text-ash-light">4.2 ha</dd>
                </div>
                <div>
                  <MonoLabel as="dt" size="xs" className="text-on-dark-muted">Canopy by</MonoLabel>
                  <dd className="type-mono mt-1 text-ash-light">2031</dd>
                </div>
              </dl>
            </HudPanel>
            <HudPanel className="absolute right-6 bottom-6 w-[min(20rem,calc(100%-3rem))]">
              <p className="type-small">Your cursor is the lens. Inside it: this slope once the saplings take.</p>
              <PillButton variant="lichen" arrow className="mt-3 w-full justify-between" to="/plant">
                Plant a tree · from €4
              </PillButton>
            </HudPanel>
          </div>
        </Container>
      </section>
    </main>
  )
}

function Ground({ tone }: { tone: 'light' | 'dark' }) {
  const dark = tone === 'dark'
  return (
    <section className={cn('py-16', dark ? 'bg-charcoal text-ash-light' : 'bg-mist text-charcoal')}>
      <Container>
        <MonoLabel className={dark ? 'text-on-dark-muted' : 'text-moss'}>
          {dark ? 'Ground · charcoal #15120E' : 'Ground · mist #EBEAE8'}
        </MonoLabel>

        <Block label="Display XL · 138 / 0.9" dark={dark}>
          <h1 className="type-display-xl">
            Every order
            <span className={cn('type-italic-line', dark && 'text-lichen')}>grows it back.</span>
          </h1>
        </Block>
        <Block label="Display L · 104 / 0.92" dark={dark}>
          <p className="type-display-l">
            Plants that
            <span className="type-italic-line">pay it forward.</span>
          </p>
        </Block>
        <Block label="Display M · 64–76 / 0.95" dark={dark}>
          <p className="type-display-m">
            Your corner
            <span className="type-italic-line">of SG-07.</span>
          </p>
        </Block>
        <Block label="H2 · 40" dark={dark}>
          <p className="type-h2">From ash to canopy</p>
        </Block>
        <Block label="Body · 17 / 1.5 · Small · 15" dark={dark}>
          <p className="type-body max-w-[34rem]">
            Houseplants for you, bare-root saplings for plot SG-07. Each order funds replanting, shown on every card in square metres.
          </p>
          <p className={cn('type-small mt-3 max-w-[34rem]', dark ? 'text-on-dark-muted' : 'text-soot')}>
            Plot, crews and figures are part of a concept. No money is taken.
          </p>
        </Block>
        <Block label="Mono label · 12 / +0.06em · 11 / +0.08em" dark={dark}>
          <div className="flex flex-wrap items-baseline gap-6">
            <MonoLabel>Plot SG-07</MonoLabel>
            <MonoLabel size="xs">33% planted</MonoLabel>
            <MonoLabel size="xs" className={dark ? 'text-lichen' : 'text-moss'}>Plants 3 trees</MonoLabel>
          </div>
        </Block>

        <Block label="PillButton · variants" dark={dark}>
          <div className="flex flex-wrap items-center gap-3">
            {dark ? (
              <>
                <PillButton variant="light">Light</PillButton>
                <PillButton variant="lichen" arrow>Continue</PillButton>
                <PillButton variant="outline">Outline</PillButton>
                <PillButton variant="light" href="#top">Anchor</PillButton>
              </>
            ) : (
              <>
                <PillButton variant="dark">Dark</PillButton>
                <PillButton variant="dark" arrow>Checkout · demo, no payment</PillButton>
                <PillButton variant="outline">Outline</PillButton>
                <PillButton variant="dark" to="/shop" arrow>Router link</PillButton>
              </>
            )}
            <PillButton variant={dark ? 'light' : 'dark'} disabled>Disabled</PillButton>
          </div>
          {!dark && (
            <p className="type-small mt-3 text-soot">Lichen is for dark grounds only, so it is shown on charcoal and over the photograph.</p>
          )}
        </Block>
        <Block label="PillButton · sizes sm / md / lg" dark={dark}>
          <div className="flex flex-wrap items-center gap-3">
            <PillButton variant="outline" size="sm">Add to cart</PillButton>
            <PillButton variant={dark ? 'light' : 'dark'} size="md">Add to cart</PillButton>
            <PillButton variant={dark ? 'lichen' : 'dark'} size="lg" arrow>Add to cart</PillButton>
          </div>
        </Block>
        <Block label="Hairline" dark={dark}>
          <div className="flex h-12 items-center gap-6">
            <Hairline tone={tone} className="max-w-64" />
            <Hairline tone={tone} orientation="vertical" />
            <MonoLabel size="xs">Horizontal · vertical</MonoLabel>
          </div>
        </Block>
      </Container>
    </section>
  )
}

function Block({ label, dark, children }: { label: string; dark: boolean; children: ReactNode }) {
  return (
    <div className="mt-10">
      <Hairline tone={dark ? 'dark' : 'light'} />
      <MonoLabel size="xs" as="p" className={cn('mt-3 mb-5', dark ? 'text-on-dark-muted' : 'text-moss')}>
        {label}
      </MonoLabel>
      {children}
    </div>
  )
}
