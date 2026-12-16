import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import HudPanel from '../components/HudPanel.tsx'
import Hairline from '../components/Hairline.tsx'
import MonoLabel from '../components/MonoLabel.tsx'
import PillButton from '../components/PillButton.tsx'
import { useFinePointer, usePrefersReducedMotion } from '../hooks/useMediaQuery.ts'
import { getPlot, plotProgress, pricePerTree } from '../lib/content.ts'
import { cn } from '../lib/cn.ts'

gsap.registerPlugin(useGSAP)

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

/** Where the lens rests (percent of the hero) and how big it is at rest, before the pointer enters. */
const LENS_REST = { x: 63, y: 56, scale: 0.85 }
/** Max parallax travel in px per depth; vertical travel is 60% of horizontal. Layers move against the cursor. */
const PARALLAX = { bg: 6, mid: 14, fg: 30 } as const
const PARALLAX_Y = 0.6
/** Split slider defaults: share of the frame showing the regrown slope. */
const SPLIT_DEFAULT = 55
const SPLIT_DEFAULT_REDUCED = 50

/**
 * lens  — mouse / trackpad with motion allowed: circular lens follows the cursor, layers parallax.
 * split — touch, or reduced motion: vertical split driven by a range input; nothing moves on its own.
 */
type RevealMode = 'lens' | 'split'

/**
 * Lens + parallax for pointer devices. Tweens run only while the pointer is over the hero
 * (plus the short ease back to rest on leave); nothing is scheduled when it is elsewhere.
 */
function useLensInteraction(sectionRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useGSAP(
    () => {
      const el = sectionRef.current
      if (!enabled || !el) return

      // Tween a plain object and write the CSS variables from it: avoids GSAP parsing custom-property units.
      const lens = { x: LENS_REST.x, y: LENS_REST.y, scale: LENS_REST.scale }
      const render = () => {
        el.style.setProperty('--lens-x', `${lens.x}%`)
        el.style.setProperty('--lens-y', `${lens.y}%`)
        el.style.setProperty('--lens-scale', String(lens.scale))
      }
      render()

      const trail = { duration: 0.6, ease: 'power3.out', onUpdate: render }
      const toX = gsap.quickTo(lens, 'x', trail)
      const toY = gsap.quickTo(lens, 'y', trail)
      const toScale = gsap.quickTo(lens, 'scale', { duration: 0.5, ease: 'power3.out', onUpdate: render })

      // Burnt and regrown images of the same depth share one tween, so they never drift apart.
      const movers = (Object.keys(PARALLAX) as Array<keyof typeof PARALLAX>).map((depth) => {
        const imgs = el.querySelectorAll<HTMLImageElement>(`img[data-depth="${depth}"]`)
        const opts = { duration: 0.8, ease: 'power3.out' }
        return { max: PARALLAX[depth], x: gsap.quickTo(imgs, 'x', opts), y: gsap.quickTo(imgs, 'y', opts) }
      })

      let inside = false
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return
        if (!inside) {
          inside = true
          toScale(1)
        }
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width
        const py = (e.clientY - r.top) / r.height
        toX(px * 100)
        toY(py * 100)
        const nx = px * 2 - 1
        const ny = py * 2 - 1
        for (const m of movers) {
          m.x(-nx * m.max)
          m.y(-ny * m.max * PARALLAX_Y)
        }
      }
      const onLeave = () => {
        inside = false
        toX(LENS_REST.x)
        toY(LENS_REST.y)
        toScale(LENS_REST.scale)
        for (const m of movers) {
          m.x(0)
          m.y(0)
        }
      }

      el.addEventListener('pointerenter', onMove)
      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onLeave)
      return () => {
        el.removeEventListener('pointerenter', onMove)
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onLeave)
        el.style.removeProperty('--lens-x')
        el.style.removeProperty('--lens-y')
        el.style.removeProperty('--lens-scale')
      }
    },
    { scope: sectionRef, dependencies: [enabled], revertOnUpdate: true },
  )
}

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

/** Forest hero: burnt scene, regrown scene revealed by a cursor lens (pointer) or a split slider (touch). */
export default function ForestHero() {
  const sectionRef = useRef<HTMLElement>(null)
  const finePointer = useFinePointer()
  const reducedMotion = usePrefersReducedMotion()
  const mode: RevealMode = finePointer && !reducedMotion ? 'lens' : 'split'

  const [split, setSplit] = useState(reducedMotion ? SPLIT_DEFAULT_REDUCED : SPLIT_DEFAULT)
  // Reset to the right default when the motion preference flips.
  useEffect(() => setSplit(reducedMotion ? SPLIT_DEFAULT_REDUCED : SPLIT_DEFAULT), [reducedMotion])

  useLensInteraction(sectionRef, mode === 'lens')

  return (
    <section
      ref={sectionRef}
      aria-labelledby="forest-hero-title"
      data-mode={mode}
      style={{ '--split': `${100 - split}%` } as CSSProperties}
      className="hero-lens-scope relative isolate h-svh min-h-[720px] overflow-hidden bg-charcoal text-ash-light"
    >
      <p className="sr-only">
        {mode === 'lens'
          ? `A burnt forest slope. Inside a circular lens that follows the pointer, the same slope regrown as it should look by ${plot.canopyBy}.`
          : `A burnt forest slope. To the right of a dividing line, the same slope regrown as it should look by ${plot.canopyBy}.`}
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

      {mode === 'lens' ? (
        /* Lens ring and tag, same centre and radius as the clip */
        <div aria-hidden="true" className="hero-lens-ring pointer-events-none absolute rounded-full border border-lichen">
          <MonoLabel
            size="xs"
            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xs bg-lichen px-1.5 py-0.5 whitespace-nowrap text-fern"
          >
            This slope · {plot.canopyBy}
          </MonoLabel>
        </div>
      ) : (
        /* Split line and tag, at the same --split as the clip */
        <div aria-hidden="true" className="hero-split-line pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-lichen">
          <MonoLabel
            size="xs"
            className="absolute top-[30%] left-1/2 -translate-x-1/2 rounded-xs bg-lichen px-1.5 py-0.5 whitespace-nowrap text-fern"
          >
            {plot.canopyBy} →
          </MonoLabel>
        </div>
      )}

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
            {mode === 'lens' ? (
              <p className="type-small text-ash-light">Your cursor is the lens. Inside it: this slope once the saplings take.</p>
            ) : (
              <SplitControl value={split} onChange={setSplit} />
            )}
            <PillButton variant="lichen" arrow to="/plant" className="mt-4 w-full justify-between">
              Plant a tree · from €{pricePerTree}
            </PillButton>
          </HudPanel>

          {/* Sits on bright rock: ash light with a soft charcoal shadow keeps it legible. */}
          <div className="absolute bottom-10 hidden items-center gap-10 text-ash-light [text-shadow:0_1px_10px_var(--color-charcoal)] lg:flex">
            <MonoLabel size="xs">{plot.coords}</MonoLabel>
            <MonoLabel size="xs">Field station 07</MonoLabel>
            <Link to="/shop" className="pointer-events-auto rounded-xs transition-colors duration-200 hover:text-mist">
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

/** Touch / reduced-motion control: the share of the frame showing the regrown slope. */
function SplitControl({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-lichen">
        <MonoLabel size="xs">
          Plot {plot.id} · {plot.name}
        </MonoLabel>
        <MonoLabel size="xs" className="text-ash-light">
          {fmt(plot.planted)} / {fmt(plot.target)}
        </MonoLabel>
      </div>
      <label htmlFor={id} className="type-small mt-2 block text-ash-light">
        Drag to see this slope in {plot.canopyBy}
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${value}% of the slope shown as it will look in ${plot.canopyBy}`}
        style={{ '--fill': `${value}%` } as CSSProperties}
        className="hero-range mt-2"
      />
    </div>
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
