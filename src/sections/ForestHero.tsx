import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import HudPanel from '../components/HudPanel.tsx'
import Line from '../components/Line.tsx'
import Hairline from '../components/Hairline.tsx'
import MonoLabel from '../components/MonoLabel.tsx'
import PillButton from '../components/PillButton.tsx'
import { useFinePointer, usePrefersReducedMotion } from '../hooks/useMediaQuery.ts'
import { getPlot, plotProgress, pricePerTree } from '../lib/content.ts'
import { cn } from '../lib/cn.ts'
import type { RevealState } from '../lib/heroParticles.ts'
import { getLensMaskUrl, supportsMaskImage } from '../lib/lensMask.ts'

gsap.registerPlugin(useGSAP)

import { imgAttrs, responsiveImage, type ResponsiveImage } from '../lib/responsive.ts'

const burntBg = responsiveImage('hero/forest-burnt-bg')
const burntMid = responsiveImage('hero/forest-burnt-mid')
const burntFg = responsiveImage('hero/forest-burnt-fg')
const regrownBg = responsiveImage('hero/forest-regrown-bg')
const regrownMid = responsiveImage('hero/forest-regrown-mid')
const regrownFg = responsiveImage('hero/forest-regrown-fg')
const particlesAsh = responsiveImage('particles/particles-ash')
const particlesPollen = responsiveImage('particles/particles-pollen')
/** A layer is 106% of the hero box, cover-cropped: as wide as the viewport or as tall-and-16:9, whichever is larger.
 *  Phones get a deliberately lower pick (the layers are soft photographs under a scrim). */
const LAYER_SIZES = '(max-width: 767px) 450px, max(106vw, 189vh)'

const plot = getPlot('SG-07')!
const fmt = (n: number) => n.toLocaleString('en-US')

/** Where the lens rests (percent of the hero) and how big it is at rest, before the pointer enters. */
const LENS_REST = { x: 63, y: 56, scale: 0.85 }
/** Max parallax travel in px per depth; vertical travel is 60% of horizontal. Layers move against the cursor. */
const PARALLAX = { bg: 6, mid: 14, fg: 30 } as const
const PARALLAX_Y = 0.6
/** Split slider defaults: share of the frame showing the regrown slope. */
const SPLIT_DEFAULT = 55
/** Half of heroParticles' defaults (250 ash, 24 embers). */
const PARTICLES_LIGHT = { ash: 125, ember: 12 }
const SPLIT_DEFAULT_REDUCED = 50
const lensValueText = (x: number) => `Lens ${x}% across the slope, showing it regrown as it should look by ${plot.canopyBy}`

/**
 * lens  — mouse / trackpad with motion allowed: circular lens follows the cursor, layers parallax.
 * split — touch, or reduced motion: vertical split driven by a range input; nothing moves on its own.
 */
type RevealMode = 'lens' | 'split'

/**
 * Lens + parallax for pointer devices. Tweens run only while the pointer is over the hero
 * (plus the short ease back to rest on leave); nothing is scheduled when it is elsewhere.
 */
function useLensInteraction(
  sectionRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  /** Shared with the particle shader, which reads it every frame. */
  reveal: RevealState,
  /** Keyboard alternative: a focusable slider that walks the lens across the slope. */
  sliderRef: RefObject<HTMLElement | null>,
) {
  useGSAP(
    () => {
      const el = sectionRef.current
      if (!enabled || !el) return

      // Tween a plain object and write the CSS variables from it: avoids GSAP parsing custom-property units.
      // Unitless 0–100: CSS derives both the circle position and the noise-mask offset from these.
      const lens = { x: LENS_REST.x, y: LENS_REST.y, scale: LENS_REST.scale }
      const render = () => {
        el.style.setProperty('--lens-xn', String(lens.x))
        el.style.setProperty('--lens-yn', String(lens.y))
        el.style.setProperty('--lens-scale', String(lens.scale))
        reveal.lensX = lens.x
        reveal.lensY = lens.y
        reveal.lensScale = lens.scale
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
      // Last pointer position in viewport coordinates. Scrolling (native or Lenis) moves the hero under a
      // still cursor, so on scroll the same point is measured again against the hero's new rect.
      let last: { x: number; y: number } | null = null
      const track = (clientX: number, clientY: number) => {
        const r = el.getBoundingClientRect()
        const px = (clientX - r.left) / r.width
        const py = (clientY - r.top) / r.height
        if (px < 0 || px > 1 || py < 0 || py > 1) {
          onLeave()
          return
        }
        if (!inside) {
          inside = true
          toScale(1)
        }
        toX(px * 100)
        toY(py * 100)
        const nx = px * 2 - 1
        const ny = py * 2 - 1
        for (const m of movers) {
          m.x(-nx * m.max)
          m.y(-ny * m.max * PARALLAX_Y)
        }
      }
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return
        last = { x: e.clientX, y: e.clientY }
        track(e.clientX, e.clientY)
      }
      const onScroll = () => {
        if (last) track(last.x, last.y)
      }
      function onLeave() {
        if (!inside) return
        inside = false
        toX(LENS_REST.x)
        toY(LENS_REST.y)
        toScale(LENS_REST.scale)
        for (const m of movers) {
          m.x(0)
          m.y(0)
        }
      }
      const onPointerLeave = () => {
        last = null
        onLeave()
      }

      // Keyboard: the slider puts the lens at a share of the width, at rest height, full size.
      const slider = sliderRef.current
      let keyX = LENS_REST.x
      let keyActive = false
      const describe = () => {
        if (!slider) return
        slider.setAttribute('aria-valuenow', String(keyX))
        slider.setAttribute('aria-valuetext', lensValueText(keyX))
      }
      const placeByKey = () => {
        keyActive = true
        inside = true
        toScale(1)
        toX(keyX)
        toY(LENS_REST.y)
        const nx = keyX / 50 - 1
        for (const m of movers) {
          m.x(-nx * m.max)
          m.y(0)
        }
        describe()
      }
      const onSliderKey = (e: KeyboardEvent) => {
        const step: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 20, PageDown: -20 }
        let next = keyX
        if (e.key in step) next = keyX + step[e.key]
        else if (e.key === 'Home') next = 0
        else if (e.key === 'End') next = 100
        else return
        e.preventDefault()
        keyX = Math.min(100, Math.max(0, next))
        placeByKey()
      }
      const onSliderFocus = () => {
        // Only a keyboard focus moves the lens; a click on the page that lands focus here does not.
        if (slider?.matches(':focus-visible')) placeByKey()
      }
      const onSliderBlur = () => {
        if (!keyActive) return
        keyActive = false
        if (!last) onLeave()
      }
      describe()
      slider?.addEventListener('keydown', onSliderKey)
      slider?.addEventListener('focus', onSliderFocus)
      slider?.addEventListener('blur', onSliderBlur)

      el.addEventListener('pointerenter', onMove)
      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onPointerLeave)
      window.addEventListener('scroll', onScroll, { passive: true })
      return () => {
        slider?.removeEventListener('keydown', onSliderKey)
        slider?.removeEventListener('focus', onSliderFocus)
        slider?.removeEventListener('blur', onSliderBlur)
        window.removeEventListener('scroll', onScroll)
        el.removeEventListener('pointerenter', onMove)
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onPointerLeave)
        el.style.removeProperty('--lens-xn')
        el.style.removeProperty('--lens-yn')
        el.style.removeProperty('--lens-scale')
      }
    },
    { scope: sectionRef, dependencies: [enabled], revertOnUpdate: true },
  )
}

/**
 * Organic lens edge: draws the noise mask once (when the browser is idle) and hands it to CSS.
 * Without mask-image support data-mask is never set and the circle clip-path stays.
 */
function useLensMask(sectionRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = sectionRef.current
    if (!enabled || !el || !supportsMaskImage()) return
    const cancel = whenIdle(() => {
      try {
        el.style.setProperty('--lens-mask', `url("${getLensMaskUrl()}")`)
        el.dataset.mask = ''
      } catch {
        // No 2D canvas: keep the clip-path.
      }
    })
    return () => {
      cancel()
      delete el.dataset.mask
      el.style.removeProperty('--lens-mask')
    }
  }, [sectionRef, enabled])
}

/** Marks the hero data-offscreen while it is out of view, which pauses the CSS breathing. */
function useOffscreenFlag(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) delete el.dataset.offscreen
      else el.dataset.offscreen = ''
    })
    io.observe(el)
    return () => io.disconnect()
  }, [sectionRef])
}

type ParticleMode = 'webgl' | 'images'

/**
 * Three.js particles. `three` is imported only after the page has loaded and the browser is idle,
 * so it never competes with the hero images. Any failure falls back to the particle images.
 */
function useHeroParticles(
  sectionRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  enabled: boolean,
  reveal: RevealState,
  onFail: () => void,
) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const host = sectionRef.current
    const canvas = canvasRef.current
    if (!enabled || !host || !canvas) return
    let instance: { destroy: () => void } | null = null
    let disposed = false
    const cancel = afterLoadIdle(() => {
      import('../lib/heroParticles.ts')
        .then(({ createHeroParticles }) => {
          if (disposed) return
          // Half the particles on phones and on low-core devices (often the same ones).
          const light = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4
          instance = createHeroParticles({
            canvas,
            host,
            getReveal: () => reveal,
            ...(light && { ashCount: PARTICLES_LIGHT.ash, emberCount: PARTICLES_LIGHT.ember }),
          })
          setReady(true)
        })
        .catch(() => {
          if (!disposed) onFail()
        })
    })
    return () => {
      disposed = true
      cancel()
      instance?.destroy()
      setReady(false)
    }
  }, [sectionRef, canvasRef, enabled, reveal, onFail])
  return ready
}

/** Run when the browser is idle (falls back to a short timeout). Returns a cancel function. */
function whenIdle(fn: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: 1500 })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(fn, 200)
  return () => window.clearTimeout(id)
}

/** Run after the window load event, then when idle. Returns a cancel function. */
function afterLoadIdle(fn: () => void): () => void {
  let cancelIdle = () => {}
  const start = () => {
    cancelIdle = whenIdle(fn)
  }
  if (document.readyState === 'complete') {
    start()
    return () => cancelIdle()
  }
  window.addEventListener('load', start, { once: true })
  return () => {
    window.removeEventListener('load', start)
    cancelIdle()
  }
}

interface LayerProps {
  image: ResponsiveImage
  /** Clip to the lens (regrown layers, pollen). The clip sits on an unscaled wrapper in section space. */
  lens?: boolean
  eager?: boolean
  /** high = the LCP layer; low = hidden under the lens at rest, needed a moment later. */
  priority?: 'high' | 'low'
  /** Particles: black-ground sheets composited with screen. */
  blend?: boolean
  className?: string
  depth: 'bg' | 'mid' | 'fg' | 'particles'
}

/**
 * One full-bleed image layer. The image is scaled to 106% (inset −3%) so the parallax never
 * shows an edge; `data-depth` is the hook the parallax uses.
 * Lens layers get an extra counter wrapper: the outer one carries the clip or noise mask and its
 * breathing transform, the inner one undoes that transform so the photograph stays still.
 */
function Layer({ image, lens, eager, priority, blend, className, depth }: LayerProps) {
  const img = (
    <img
      {...imgAttrs(image, LAYER_SIZES)}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ?? 'auto'}
      data-depth={depth}
      className="absolute inset-[-3%] h-[106%] w-[106%] max-w-none object-cover"
    />
  )
  return (
    // The blend sits on the wrapper: its clip-path / opacity start a new group, so a blend on the <img>
    // would only mix with the empty wrapper and paint the sheet's black ground opaque.
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0', lens && 'hero-lens-clip', blend && 'mix-blend-screen', className)}
    >
      {lens ? <div className="hero-lens-counter absolute inset-0">{img}</div> : img}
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

  // One mutable object the particle shader reads every frame (no React re-renders involved).
  const [reveal] = useState<RevealState>(() => ({
    mode,
    lensX: LENS_REST.x,
    lensY: LENS_REST.y,
    lensScale: LENS_REST.scale,
    splitX: 100 - split,
  }))
  reveal.mode = mode
  reveal.splitX = 100 - split
  if (mode !== 'lens') {
    reveal.lensX = LENS_REST.x
    reveal.lensY = LENS_REST.y
    reveal.lensScale = LENS_REST.scale
  }

  const lensSliderRef = useRef<HTMLDivElement>(null)
  useLensInteraction(sectionRef, mode === 'lens', reveal, lensSliderRef)
  useLensMask(sectionRef, mode === 'lens')
  useOffscreenFlag(sectionRef)

  // WebGL particles unless motion is reduced or WebGL is missing; otherwise the particle images.
  const [webglOk, setWebglOk] = useState(true)
  const particleMode: ParticleMode = !reducedMotion && webglOk ? 'webgl' : 'images'
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onParticlesFail = useCallback(() => setWebglOk(false), [])
  const particlesReady = useHeroParticles(sectionRef, canvasRef, particleMode === 'webgl', reveal, onParticlesFail)

  return (
    <section
      ref={sectionRef}
      aria-labelledby="forest-hero-title"
      data-mode={mode}
      data-particles={particleMode}
      style={{ '--split': `${100 - split}%` } as CSSProperties}
      className="ground-dark hero-lens-scope relative isolate h-svh min-h-[720px] overflow-hidden short:min-h-[20rem]! bg-charcoal text-ash-light"
    >
      <p className="sr-only">
        {mode === 'lens'
          ? `A burnt forest slope. Inside a circular lens that follows the pointer, the same slope regrown as it should look by ${plot.canopyBy}.`
          : `A burnt forest slope. To the right of a dividing line, the same slope regrown as it should look by ${plot.canopyBy}.`}
      </p>

      {/* 1–4: backgrounds and mids, burnt base with regrown clipped above each */}
      <Layer image={burntBg} depth="bg" eager priority="high" />
      <Layer image={regrownBg} depth="bg" eager priority="low" lens />
      <Layer image={burntMid} depth="mid" eager />
      <Layer image={regrownMid} depth="mid" eager priority="low" lens />

      {/* 5: left scrim for the headline */}
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0" />

      {/* 6: headline, between mid and fg so the ferns overlap its letters */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[50%] md:bottom-[40%] short:top-[5.25rem]! short:bottom-auto!">
        <div className="mx-auto w-full max-w-[86rem] px-4 md:max-w-[90rem] md:px-12">
          <h1 id="forest-hero-title" data-reveal="lines" className="type-display-xl text-mist short:text-[3.5rem]!">
            <Line>Every order</Line>{' '}
            <Line className="type-italic-line text-lichen">grows it back.</Line>
          </h1>
        </div>
      </div>

      {/* 7–8: foregrounds */}
      <Layer image={burntFg} depth="fg" eager />
      <Layer image={regrownFg} depth="fg" eager priority="low" lens />
      {/* From 1024 the mono coordinates line sits on the foreground rock: a low fade above the fg keeps it AA. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-36 bg-linear-to-t from-charcoal/45 to-transparent lg:block"
      />

      {/* 9–10: particles — ash and embers in the burnt area, pollen where it has regrown */}
      {particleMode === 'webgl' ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700',
            particlesReady ? 'opacity-100' : 'opacity-0',
          )}
        />
      ) : (
        <>
          <Layer image={particlesAsh} depth="particles" blend priority="low" className="opacity-80" />
          <Layer image={particlesPollen} depth="particles" blend priority="low" lens />
        </>
      )}

      {mode === 'lens' ? (
        /* Lens ring, same centre and radius as the clip. Its tag rides the top of the ring but never goes up
           under the header pills (hero-lens-tag clamps it). */
        <>
          <div aria-hidden="true" className="hero-lens-ring pointer-events-none absolute rounded-full border border-lichen" />
          <MonoLabel
            size="xs"
            aria-hidden="true"
            className="hero-lens-tag pointer-events-none absolute rounded-xs bg-lichen px-1.5 py-0.5 whitespace-nowrap text-fern"
          >
            This slope · {plot.canopyBy}
          </MonoLabel>
        </>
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
          <p className="type-body text-halo absolute top-[53%] max-w-[25rem] pr-4 text-ash-light md:top-[65%] short:top-[13rem]! short:max-w-[19rem]! short:text-[0.9375rem]!">
            <span aria-hidden="true" className="mr-2 inline-block size-1.5 -translate-y-0.5 rounded-full bg-ember align-middle" />
            Plants for your room, saplings for a burnt slope. Every order funds a square metre of replanting —{' '}
            {mode === 'lens' ? 'move the lens' : 'drag the line'} to see where it goes.
          </p>

          <PlotPanel />
          <PlotPanelCompact />

          <HudPanel data-reveal="fade" data-reveal-delay="0.55" className="pointer-events-auto absolute inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] short:inset-x-auto short:right-[max(1rem,env(safe-area-inset-right))]! short:bottom-[max(1rem,env(safe-area-inset-bottom))]! short:w-[18rem]! short:p-3.5 md:inset-x-auto md:right-12 md:bottom-12 md:w-[22.5rem]">
            {mode === 'lens' ? (
              <>
                <p className="type-small text-ash-light">Your cursor is the lens. Inside it: this slope once the saplings take.</p>
                {/* Keyboard alternative to the cursor: visually hidden; while focused the lens ring shows the focus. */}
                <div
                  ref={lensSliderRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="Lens position"
                  aria-orientation="horizontal"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={LENS_REST.x}
                  aria-valuetext={lensValueText(LENS_REST.x)}
                  className="hero-lens-key sr-only"
                />
              </>
            ) : (
              <SplitControl value={split} onChange={setSplit} />
            )}
            <PillButton variant="lichen" arrow to="/plant" className="mt-4 w-full justify-between">
              Plant a tree · from €{pricePerTree}
            </PillButton>
          </HudPanel>

          {/* Sits on bright rock: ash light with a soft charcoal shadow keeps it legible. */}
          <div className="absolute bottom-10 hidden items-center gap-10 text-ash-light text-halo lg:flex">
            <MonoLabel size="xs">{plot.coords}</MonoLabel>
            <MonoLabel size="xs">Field station 07</MonoLabel>
            <Link to="/shop" className="tap-target pointer-events-auto rounded-xs transition-colors duration-200 hover:text-mist">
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
      {/* One line at every width: the plot name drops out on small phones and in the narrower landscape panel. */}
      <div className="flex items-baseline justify-between gap-3 whitespace-nowrap text-lichen">
        <MonoLabel size="xs">
          <span className="sm:hidden short:inline!">{plot.id}</span>
          <span className="hidden sm:inline short:hidden!">
            Plot {plot.id} · {plot.name}
          </span>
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

/**
 * HUD 1, compact: title and progress only, for 768–1279 where the full panel would reach the headline.
 * Top right, under the header; hidden on short landscape screens where the headline needs the height.
 */
function PlotPanelCompact() {
  const pct = Math.round(plotProgress(plot) * 100)
  return (
    <HudPanel
      as="aside"
      data-reveal="fade"
      data-reveal-delay="0.45"
      aria-label={`Field plot ${plot.id}`}
      className="pointer-events-auto absolute top-24 right-12 hidden w-64 p-3.5 md:[@media(min-height:40rem)]:block xl:hidden!"
    >
      <div className="flex items-center justify-between text-lichen">
        <MonoLabel size="xs">Field plot {plot.id}</MonoLabel>
        <MonoLabel size="xs" className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-lichen" />
          Live
        </MonoLabel>
      </div>
      <p className="mt-1.5 font-display text-lg leading-tight font-normal text-mist">{plot.name}</p>
      <dl className="mt-3 grid grid-cols-[1fr_auto] items-baseline">
        <MonoLabel as="dt" size="xs" className="text-ash-light">Planted</MonoLabel>
        <dd className="type-mono-xs text-mist">
          {fmt(plot.planted)} / {fmt(plot.target)}
        </dd>
        <dd aria-hidden="true" className="col-span-2 mt-2 h-0.5 bg-hairline-dark">
          <div className="h-full bg-lichen" style={{ width: `${pct}%` }} />
        </dd>
      </dl>
    </HudPanel>
  )
}

/** HUD 1: field plot readout, driven by plots.json. Shown from 1280px, where it clears the headline. */
function PlotPanel() {
  const pct = Math.round(plotProgress(plot) * 100)
  return (
    <HudPanel
      as="aside"
      data-reveal="fade"
      data-reveal-delay="0.45"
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
          <MonoLabel as="dt" size="xs" className="text-ash-light">Area</MonoLabel>
          <dd className="mt-1 font-mono text-[0.9375rem] text-mist">{plot.areaHa} ha</dd>
        </div>
        <div>
          <MonoLabel as="dt" size="xs" className="text-ash-light">Canopy by</MonoLabel>
          <dd className="mt-1 font-mono text-[0.9375rem] text-mist">{plot.canopyBy}</dd>
        </div>
        <div className="col-span-2 grid grid-cols-[1fr_auto] items-baseline">
          <MonoLabel as="dt" size="xs" className="text-ash-light">Planted</MonoLabel>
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
        <span className="text-ash-light">Species</span>&nbsp; {plot.species.join(' · ')}
      </p>
    </HudPanel>
  )
}
