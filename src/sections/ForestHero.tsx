import { Link } from 'react-router-dom'
import HudPanel from '../components/HudPanel.tsx'
import Hairline from '../components/Hairline.tsx'
import MonoLabel from '../components/MonoLabel.tsx'
import PillButton from '../components/PillButton.tsx'
import { getPlot, plotProgress, pricePerTree } from '../lib/content.ts'
import { cn } from '../lib/cn.ts'

import burntBg from '../assets/images/hero/forest-burnt-bg.webp'
import burntMid from '../assets/images/hero/forest-burnt-mid.webp'
import burntFg from '../assets/images/hero/forest-burnt-fg.webp'
import regrownBg from '../assets/images/hero/forest-regrown-bg.webp'
import regrownMid from '../assets/images/hero/forest-regrown-mid.webp'
import regrownFg from '../assets/images/hero/forest-regrown-fg.webp'
import particlesAsh from '../assets/images/particles/particles-ash.webp'
import particlesPollen from '../assets/images/particles/particles-pollen.webp'

/** Intrinsic size of every hero layer and particle sheet. */
const IMG_W = 2720
const IMG_H = 1530

const plot = getPlot('SG-07')!
const fmt = (n: number) => n.toLocaleString('en-US')

interface LayerProps {
  src: string
  /** Clip to the lens (regrown layers, pollen). The clip sits on an unscaled wrapper in section space. */
  lens?: boolean
  eager?: boolean
  priority?: boolean
  /** Particles: black-ground sheets composited with screen. */
  blend?: boolean
  className?: string
  depth: 'bg' | 'mid' | 'fg' | 'particles'
}

/**
 * One full-bleed image layer. The image is scaled to 106% (inset −3%) so the Stage 5 parallax never
 * shows an edge; `data-depth` is the hook that parallax will use.
 */
function Layer({ src, lens, eager, priority, blend, className, depth }: LayerProps) {
  return (
    // The blend sits on the wrapper: its clip-path / opacity start a new group, so a blend on the <img>
    // would only mix with the empty wrapper and paint the sheet's black ground opaque.
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0', lens && 'hero-lens-clip', blend && 'mix-blend-screen', className)}
    >
      <img
        src={src}
        alt=""
        width={IMG_W}
        height={IMG_H}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        data-depth={depth}
        className="absolute inset-[-3%] h-[106%] w-[106%] max-w-none object-cover"
      />
    </div>
  )
}

/** Forest hero, static (Stage 4). Burnt scene with the regrown scene inside a fixed lens. */
export default function ForestHero() {
  return (
    <section
      aria-labelledby="forest-hero-title"
      className="hero-lens-scope relative isolate h-svh min-h-[720px] overflow-hidden bg-charcoal text-ash-light"
    >
      <p className="sr-only">
        A burnt forest slope. Inside a circular lens, the same slope regrown as it should look by {plot.canopyBy}.
      </p>

      {/* 1–4: backgrounds and mids, burnt base with regrown clipped above each */}
      <Layer src={burntBg} depth="bg" eager priority />
      <Layer src={regrownBg} depth="bg" eager lens />
      <Layer src={burntMid} depth="mid" eager priority />
      <Layer src={regrownMid} depth="mid" eager lens />

      {/* 5: left scrim for the headline */}
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0" />

      {/* 6: headline, between mid and fg so the ferns overlap its letters */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[50%] md:bottom-[40%]">
        <div className="mx-auto w-full max-w-[86rem] px-4 md:max-w-[90rem] md:px-12">
          <h1 id="forest-hero-title" className="type-display-xl text-mist">
            Every order{' '}
            <span className="type-italic-line text-lichen">grows it back.</span>
          </h1>
        </div>
      </div>

      {/* 7–8: foregrounds */}
      <Layer src={burntFg} depth="fg" eager />
      <Layer src={regrownFg} depth="fg" eager lens />

      {/* 9–10: particles — ash everywhere, pollen only inside the lens */}
      <Layer src={particlesAsh} depth="particles" blend className="opacity-80" />
      <Layer src={particlesPollen} depth="particles" blend lens />

      {/* Lens ring and tag, same centre and radius as the clip */}
      <div aria-hidden="true" className="hero-lens-ring pointer-events-none absolute rounded-full border border-lichen">
        <MonoLabel
          size="xs"
          className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[2px] bg-lichen px-1.5 py-0.5 whitespace-nowrap text-fern"
        >
          This slope · {plot.canopyBy}
        </MonoLabel>
      </div>

      {/* Top UI layer: body copy, HUD panels, footer line */}
      <div className="pointer-events-none absolute inset-0">
        <div className="relative mx-auto h-full w-full max-w-[86rem] px-4 md:max-w-[90rem] md:px-12">
          <p className="type-body absolute top-[53%] max-w-[25rem] pr-4 text-ash-light md:top-[65%]">
            <span aria-hidden="true" className="mr-2 inline-block size-1.5 -translate-y-0.5 rounded-full bg-ember align-middle" />
            Plants for your room, saplings for a burnt slope. Every order funds a square metre of replanting — move the lens
            to see where it goes.
          </p>

          <PlotPanel />

          <HudPanel className="pointer-events-auto absolute inset-x-4 bottom-4 md:inset-x-auto md:right-12 md:bottom-12 md:w-[22.5rem]">
            <p className="type-small text-ash-light">Your cursor is the lens. Inside it: this slope once the saplings take.</p>
            <PillButton variant="lichen" arrow to="/plant" className="mt-4 w-full justify-between">
              Plant a tree · from €{pricePerTree}
            </PillButton>
          </HudPanel>

          {/* Sits on bright rock: ash light with a soft charcoal shadow keeps it legible. */}
          <div className="absolute bottom-10 hidden items-center gap-10 text-ash-light [text-shadow:0_1px_10px_var(--color-charcoal)] lg:flex">
            <MonoLabel size="xs">{plot.coords}</MonoLabel>
            <MonoLabel size="xs">Field station 07</MonoLabel>
            <Link to="/shop" className="pointer-events-auto rounded-[2px] transition-colors duration-200 hover:text-mist">
              <MonoLabel size="xs">
                Scroll to shop <span aria-hidden="true">↓</span>
              </MonoLabel>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** HUD 1: field plot readout, driven by plots.json. Shown from 1280px, where it clears the headline. */
function PlotPanel() {
  const pct = Math.round(plotProgress(plot) * 100)
  return (
    <HudPanel
      as="aside"
      aria-label={`Field plot ${plot.id}`}
      className="pointer-events-auto absolute top-[8.25rem] right-12 hidden w-[22.5rem] xl:block"
    >
      <div className="flex items-center justify-between text-lichen">
        <MonoLabel size="xs">Field plot {plot.id}</MonoLabel>
        <MonoLabel size="xs" className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-lichen" />
          Live
        </MonoLabel>
      </div>
      <p className="mt-2 font-display text-[1.375rem] leading-tight font-normal text-mist">
        {plot.name}, <em className="font-light">burn scar</em>
      </p>
      <Hairline tone="dark" className="my-3" />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <MonoLabel as="dt" size="xs" className="text-on-dark-muted">Area</MonoLabel>
          <dd className="mt-1 font-mono text-[0.9375rem] text-mist">{plot.areaHa} ha</dd>
        </div>
        <div>
          <MonoLabel as="dt" size="xs" className="text-on-dark-muted">Canopy by</MonoLabel>
          <dd className="mt-1 font-mono text-[0.9375rem] text-mist">{plot.canopyBy}</dd>
        </div>
        <div className="col-span-2 grid grid-cols-[1fr_auto] items-baseline">
          <MonoLabel as="dt" size="xs" className="text-on-dark-muted">Planted</MonoLabel>
          <dd className="type-mono-xs text-mist">
            {fmt(plot.planted)} / {fmt(plot.target)}
          </dd>
          <dd aria-hidden="true" className="col-span-2 mt-2 h-0.5 bg-hairline-dark">
            <div className="h-full bg-lichen" style={{ width: `${pct}%` }} />
          </dd>
        </div>
      </dl>
      <Hairline tone="dark" className="my-3" />
      <p className="type-mono-xs text-ash-light">
        <span className="text-on-dark-muted">Species</span>&nbsp; {plot.species.join(' · ')}
      </p>
    </HudPanel>
  )
}
